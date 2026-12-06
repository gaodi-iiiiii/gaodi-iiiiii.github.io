'use strict';

function initPortrait() {
  const portrait = document.querySelector('#portrait');
  const portraitMedia = portrait.querySelector('.portrait-media');
  const canvas = document.querySelector('#portrait-canvas');
  const drawing = canvas.getContext('2d', { alpha: false });
  if (!drawing) return () => {};

  const tileSize = 480;
  const columns = 10;
  const frameDuration = 1000 / 60;
  const tileRange = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const center = { path: [0], minimum: 0 };
  // Tile ranges are original frames from the 60 fps clip. The opening
  // movement is shared, and the original look-up follows the look-right.
  const opening = tileRange(0, 13);
  const right = [...opening, ...tileRange(32, 48)];
  const tracks = {
    front: center,
    left: { path: [...opening, ...tileRange(14, 31)], minimum: 23, label: '向左看' },
    right: { path: right, minimum: 24, label: '向右看' },
    up: { path: [...right, ...tileRange(49, 71)], minimum: 46, label: '向上看' },
    down: { path: [0, ...tileRange(72, 100)], minimum: 26, label: '向下看' },
  };
  const facing = new Map();
  for (const { path, minimum, label } of Object.values(tracks)) {
    if (label) for (const tile of path.slice(minimum)) facing.set(tile, label);
  }

  const arrows = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = new Image();
  const hero = portrait.closest('.hero');
  let trail = [0];
  let goal = center.path;
  let goalDepth = 0;
  let preferredAxis = 'horizontal';
  let animationFrame = 0;
  let nextFrameTime = 0;
  let shown = -1;
  let label = '正视';
  let pointer = null;
  let touchId = null;
  let ready = false;
  let careerGaze = null;

  function drawPose() {
    const tile = trail.at(-1);
    if (tile === shown) return;
    drawing.drawImage(frames, tile % columns * tileSize, Math.floor(tile / columns) * tileSize,
      tileSize, tileSize, 0, 0, canvas.width, canvas.height);
    shown = tile;

    const nextLabel = facing.get(tile) ?? '正视';
    if (label !== nextLabel) {
      portraitMedia.setAttribute('aria-label', `3D 汉堡小人，${nextLabel}`);
      label = nextLabel;
    }
  }

  function queuePose() {
    if (!animationFrame) animationFrame = requestAnimationFrame(render);
  }

  function setGoal(direction, strength = 1) {
    const { path, minimum } = tracks[direction];
    goal = path;
    goalDepth = minimum + Math.round(strength * (path.length - 1 - minimum));
  }

  function pointAt([x, y]) {
    const bounds = portraitMedia.getBoundingClientRect();
    const horizontal = (x - bounds.left - bounds.width / 2) / Math.max(1, bounds.width * .55);
    const vertical = (y - bounds.top - bounds.height / 2) / Math.max(1, bounds.height * .55);
    const advantage = Math.abs(horizontal) - Math.abs(vertical);
    if (advantage > .12) preferredAxis = 'horizontal';
    if (advantage < -.12) preferredAxis = 'vertical';

    const across = preferredAxis === 'horizontal';
    const value = across ? horizontal : vertical;
    const deadZone = .13;
    if (Math.abs(value) <= deadZone) {
      setGoal('front');
      return;
    }
    const direction = across ? (value < 0 ? 'left' : 'right') : (value < 0 ? 'up' : 'down');
    const strength = Math.min(1, (Math.abs(value) - deadZone) / (1 - deadZone));
    setGoal(direction, strength);
  }

  function render(time) {
    animationFrame = 0;
    if (pointer) {
      pointAt(pointer);
      pointer = null;
    }

    if (trail.at(-1) !== goal[goalDepth]) {
      if (reducedMotion.matches) {
        trail = goal.slice(0, goalDepth + 1);
        drawPose();
      } else if (time + 0.8 >= nextFrameTime) {
        const depth = trail.length - 1;
        // Pop the frames already shown when reversing. Continue forward at
        // the last shared frame when changing from one look to another.
        if (depth < goalDepth && trail[depth] === goal[depth]) trail.push(goal[depth + 1]);
        else trail.pop();
        drawPose();
        nextFrameTime = nextFrameTime
          ? Math.max(nextFrameTime + frameDuration, time + frameDuration / 2)
          : time + frameDuration;
      }
    }

    if (trail.at(-1) !== goal[goalDepth]) queuePose();
    else nextFrameTime = 0;
  }

  function lookAt(event) {
    if (careerGaze) return;
    pointer = [event.clientX, event.clientY];
    queuePose();
  }

  function aim(direction) {
    pointer = null;
    setGoal(direction);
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
      if (event.pointerType !== 'touch' && !careerGaze) aim('front');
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
      if (!careerGaze) aim('front');
    });
    portrait.addEventListener('keydown', event => {
      const direction = arrows[event.key] ?? (event.key === 'Home' || event.key === 'Escape' ? 'front' : null);
      if (!direction) return;
      event.preventDefault();
      aim(direction);
    });
    portrait.addEventListener('blur', () => {
      if (!careerGaze) aim('front');
    });
  }).catch(() => {});

  return function lookAtCareer(side) {
    careerGaze = side ?? null;
    if (ready) aim(careerGaze ?? 'front');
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
