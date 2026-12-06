'use strict';

function initPortrait() {
  const portrait = document.querySelector('#portrait');
  const portraitMedia = portrait.querySelector('.portrait-media');
  const canvas = document.querySelector('#portrait-canvas');
  const drawing = canvas.getContext('2d', { alpha: false });
  if (!drawing) return () => {};

  const tileSize = 432;
  const columns = 12;
  const horizontalSteps = 48;
  const verticalSteps = 16;
  const firstVertical = 2 * horizontalSteps + 1;
  const front = horizontalSteps;
  const labels = { front: '正视', left: '向左看', right: '向右看', up: '向上看', down: '向下看' };
  const arrows = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [-1, 'vertical'], ArrowDown: [1, 'vertical'] };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = new Image();
  const hero = portrait.closest('.hero');
  let position = 0;
  let target = 0;
  let axis = 'horizontal';
  let targetAxis = 'horizontal';
  let facing = 'front';
  let displayedFrame = null;
  let animationFrame = 0;
  let lastTick = 0;
  let pointerX = null;
  let touchId = null;
  let ready = false;
  let careerGaze = 0;

  function drawTile(index, opacity = 1) {
    drawing.globalAlpha = opacity;
    drawing.drawImage(frames, index % columns * tileSize, Math.floor(index / columns) * tileSize,
      tileSize, tileSize, 0, 0, canvas.width, canvas.height);
  }

  function drawPose() {
    if (displayedFrame?.axis === axis && displayedFrame?.position === position) return;
    const horizontal = axis === 'horizontal';
    const step = horizontal ? front + position * horizontalSteps : Math.abs(position) * verticalSteps;
    const index = Math.floor(step);
    const fraction = step - index;
    const offset = firstVertical + (position > 0 ? verticalSteps : 0) - 1;
    const firstTile = horizontal ? index : index ? offset + index : front;
    const nextTile = horizontal ? index + 1 : offset + index + 1;
    drawTile(firstTile);
    if (fraction > 0.001) drawTile(nextTile, fraction);
    displayedFrame = { axis, position };

    const nextFacing = Math.abs(position) < .045 ? 'front'
      : horizontal ? (position < 0 ? 'left' : 'right') : (position < 0 ? 'up' : 'down');
    if (facing !== nextFacing) {
      portraitMedia.setAttribute('aria-label', `3D 汉堡小人，${labels[nextFacing]}`);
      facing = nextFacing;
    }
  }

  function queuePose() {
    if (!animationFrame) animationFrame = requestAnimationFrame(render);
  }

  function render(time) {
    animationFrame = 0;
    if (pointerX !== null) {
      const bounds = portraitMedia.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      target = Math.max(-1, Math.min(1, (pointerX - center) / Math.max(1, bounds.width * .57)));
      targetAxis = 'horizontal';
      pointerX = null;
    }

    // Both directions use the same playhead. A new target changes its travel
    // from the last displayed position, including when the pointer reverses.
    const instant = reducedMotion.matches;
    if (position === 0 || instant) axis = targetAxis;
    const goal = axis === targetAxis ? target : 0;
    const delta = lastTick ? Math.min(time - lastTick, 32) : 16;
    const difference = goal - position;
    if (instant || Math.abs(difference) < .002) {
      position = goal;
    } else {
      const travel = Math.min(Math.abs(difference) * (1 - Math.exp(-delta / 34)), delta * .0065);
      position += Math.sign(difference) * travel;
    }
    drawPose();

    if (axis !== targetAxis || position !== goal) {
      lastTick = time;
      queuePose();
    } else {
      lastTick = 0;
    }
  }

  function lookAt(event) {
    if (careerGaze) return;
    pointerX = event.clientX;
    queuePose();
  }

  function aim(value, nextAxis = 'horizontal') {
    pointerX = null;
    target = value;
    targetAxis = nextAxis;
    queuePose();
  }

  frames.src = canvas.dataset.frames;
  frames.decode().then(() => {
    ready = true;
    drawPose();
    portrait.classList.add('is-rendered');
    portrait.tabIndex = 0;
    if (careerGaze) aim(careerGaze);

    hero.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen' || event.pointerId === touchId) lookAt(event);
    });
    hero.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && !careerGaze) aim(0);
    });
    portraitMedia.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') {
        if (touchId !== null) return;
        touchId = event.pointerId;
        portraitMedia.setPointerCapture(touchId);
      }
      lookAt(event);
    });
    portraitMedia.addEventListener('lostpointercapture', event => {
      if (event.pointerId !== touchId) return;
      touchId = null;
      if (!careerGaze) aim(0);
    });
    portrait.addEventListener('keydown', event => {
      const point = arrows[event.key] ?? (event.key === 'Home' || event.key === 'Escape' ? [0] : null);
      if (!point) return;
      event.preventDefault();
      aim(...point);
    });
    portrait.addEventListener('blur', () => {
      if (!careerGaze) aim(0);
    });
  }).catch(() => {});

  return function lookAtCareer(side) {
    careerGaze = { left: -1, right: 1 }[side] ?? 0;
    if (ready) aim(careerGaze);
  };
}

const lookAtCareer = initPortrait();
const careerButtons = document.querySelectorAll('.career-trigger');
let hoveredCareer = null;
let focusedCareer = null;
let pinnedCareer = null;
let activeCareer = null;

function syncCareer() {
  const next = hoveredCareer ?? focusedCareer ?? pinnedCareer;
  if (activeCareer === next) return;
  if (activeCareer) {
    activeCareer.setAttribute('aria-expanded', 'false');
    activeCareer.parentElement.removeAttribute('data-active');
  }
  activeCareer = next;
  if (activeCareer) {
    activeCareer.setAttribute('aria-expanded', 'true');
    activeCareer.parentElement.setAttribute('data-active', '');
  }
  lookAtCareer(activeCareer?.parentElement.dataset.side);
}

for (const button of careerButtons) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hoveredCareer = button;
    syncCareer();
  });
  button.addEventListener('pointerleave', () => {
    if (hoveredCareer !== button) return;
    hoveredCareer = null;
    syncCareer();
  });
  button.addEventListener('focus', () => {
    if (!button.matches(':focus-visible')) return;
    focusedCareer = button;
    syncCareer();
  });
  button.addEventListener('blur', () => {
    if (focusedCareer !== button) return;
    focusedCareer = null;
    syncCareer();
  });
  button.addEventListener('click', () => {
    if (hoveredCareer === button || focusedCareer === button) return;
    pinnedCareer = pinnedCareer === button ? null : button;
    syncCareer();
  });
}

document.addEventListener('pointerdown', event => {
  if (pinnedCareer && !event.target.closest('.career-trigger')) {
    pinnedCareer = null;
    syncCareer();
  }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !activeCareer) return;
  hoveredCareer = focusedCareer = pinnedCareer = null;
  syncCareer();
});

const list = document.querySelector('.work-list');
const timelineProjects = [...list.querySelectorAll('.project')];
const keepInRange = value => Math.min(1, Math.max(0, value));
let timelineFrame = 0;

function syncTimeline() {
  timelineFrame = 0;
  const cursor = innerHeight * .42;
  const bounds = list.getBoundingClientRect();
  const markers = timelineProjects.map(project => project.querySelector('time').getBoundingClientRect().top + 6);
  const active = markers.findLastIndex(marker => cursor >= marker);
  list.style.setProperty('--vertical-progress', keepInRange((cursor - bounds.top) / Math.max(1, bounds.height)));
  for (const [index, project] of timelineProjects.entries()) {
    project.toggleAttribute('data-passed', index <= active);
    project.toggleAttribute('data-current', index === active && cursor < bounds.bottom);
  }
}

function queueTimeline() {
  if (!timelineFrame) timelineFrame = requestAnimationFrame(syncTimeline);
}

window.addEventListener('scroll', queueTimeline, { passive: true });
window.addEventListener('resize', queueTimeline);
new ResizeObserver(queueTimeline).observe(list);
window.addEventListener('pageshow', queueTimeline);
queueTimeline();
