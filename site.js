'use strict';

const introModes = {
  now: {
    title: '智能座舱交互动效设计师',
    text: '现任职于理想汽车。我设计车载界面的动态反馈、实时角色和跨屏交互。',
  },
  path: {
    title: '从二维动画到智能座舱',
    text: '从角色和镜头叙事起步，在互联网产品中做交互动效，再进入智能座舱。',
  },
  practice: {
    title: '把系统状态变成可理解的反馈',
    text: '从触发、状态和打断入手，用原型验证运动规则，再与研发一起走查。',
  },
};

function initPortrait() {
  const portrait = document.querySelector('#portrait');
  const portraitMedia = portrait.querySelector('.portrait-media');
  const canvas = document.querySelector('#portrait-canvas');
  const drawing = canvas.getContext('2d', { alpha: false });
  if (!drawing) return () => {};

  const tileSize = canvas.width;
  const columns = 8;
  const steps = 16;
  const directionOffsets = { left: 0, right: steps, up: 2 * steps, down: 3 * steps };
  const labels = { front: '正视', left: '向左看', right: '向右看', up: '向上看', down: '向下看' };
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = new Image();
  const stage = portrait.closest('.portrait-stage');
  const deadZone = 0.1;
  let displayedTile = -1;
  let facing = 'front';
  let direction = 'left';
  let strength = 0;
  let targetDirection = 'left';
  let targetStrength = 0;
  let preferredAxis = 'horizontal';
  let animationFrame = 0;
  let lastTick = 0;
  let pointer = null;
  let touchId = null;
  let ready = false;
  let careerGaze = 0;

  function drawPose() {
    const step = Math.round(strength * steps);
    const tile = step ? directionOffsets[direction] + step : 0;
    if (tile === displayedTile) return;
    drawing.drawImage(frames, tile % columns * tileSize, Math.floor(tile / columns) * tileSize,
      tileSize, tileSize, 0, 0, tileSize, tileSize);
    displayedTile = tile;
    const nextFacing = step ? direction : 'front';
    if (facing !== nextFacing) {
      portraitMedia.setAttribute('aria-label', `3D 汉堡小人，${labels[nextFacing]}`);
      facing = nextFacing;
    }
  }

  function queuePose() {
    if (!animationFrame) animationFrame = requestAnimationFrame(render);
  }

  function setTarget(horizontal, vertical) {
    const horizontalDistance = Math.abs(horizontal);
    const verticalDistance = Math.abs(vertical);
    if (horizontalDistance > verticalDistance + 0.08) preferredAxis = 'horizontal';
    if (verticalDistance > horizontalDistance + 0.08) preferredAxis = 'vertical';
    const horizontalAxis = preferredAxis === 'horizontal';
    const value = horizontalAxis ? horizontal : vertical;
    targetStrength = Math.min(1, Math.max(0, (Math.abs(value) - deadZone) / (1 - deadZone)));
    if (targetStrength > 0) {
      targetDirection = horizontalAxis
        ? (value < 0 ? 'left' : 'right')
        : (value < 0 ? 'up' : 'down');
    }
  }

  function render(time) {
    animationFrame = 0;
    if (pointer) {
      const bounds = portraitMedia.getBoundingClientRect();
      setTarget(
        (pointer[0] - bounds.left - bounds.width / 2) / (bounds.width * 0.45),
        (pointer[1] - bounds.top - bounds.height / 2) / (bounds.height * 0.45),
      );
      pointer = null;
    }

    // Each direction shares the center frame. Return through it when changing lanes.
    const delta = lastTick ? Math.min(time - lastTick, 32) : 16;
    const instant = reducedMotion.matches;
    if (instant || strength < 0.5 / steps) direction = targetDirection;
    const switching = direction !== targetDirection;
    const goal = switching ? 0 : targetStrength;
    const response = switching ? 19 : 32;
    strength = instant ? goal : goal + (strength - goal) * Math.exp(-delta / response);
    if (Math.abs(strength - goal) < 0.006) strength = goal;
    drawPose();

    if (switching || strength !== goal) {
      lastTick = time;
      queuePose();
    } else {
      lastTick = 0;
    }
  }

  function lookAt(event) {
    if (careerGaze) return;
    pointer = [event.clientX, event.clientY];
    queuePose();
  }

  function aim(horizontal, vertical) {
    pointer = null;
    setTarget(horizontal, vertical);
    queuePose();
  }

  frames.src = canvas.dataset.frames;
  frames.decode().then(() => {
    ready = true;
    drawPose();
    portrait.classList.add('is-rendered');
    portrait.tabIndex = 0;
    if (careerGaze) aim(careerGaze, 0);

    stage.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen' || event.pointerId === touchId) lookAt(event);
    });
    stage.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && !careerGaze) aim(0, 0);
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
      if (!careerGaze) aim(0, 0);
    });
    portrait.addEventListener('keydown', event => {
      const point = arrows[event.key] ?? (event.key === 'Home' || event.key === 'Escape' ? [0, 0] : null);
      if (!point) return;
      event.preventDefault();
      aim(...point);
    });
    portrait.addEventListener('blur', () => {
      if (!careerGaze) aim(0, 0);
    });
  }).catch(() => {});

  return function lookAtCareer(side) {
    careerGaze = { left: -1, right: 1 }[side] ?? 0;
    if (ready) aim(careerGaze, 0);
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

const intro = document.querySelector('.intro');
const introButtons = [...document.querySelectorAll('[data-intro]')];
const role = document.querySelector('#intro-role');
const description = document.querySelector('#intro-text');
for (const button of introButtons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const mode = introModes[button.dataset.intro];
    for (const candidate of introButtons) candidate.setAttribute('aria-pressed', String(candidate === button));
    role.textContent = mode.title;
    description.textContent = mode.text;
    intro.classList.remove('is-moving');
    requestAnimationFrame(() => intro.classList.add('is-moving'));
  });
}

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
