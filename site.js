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
  const drawing = canvas.getContext('2d');
  if (!drawing) return;

  const tileSize = 640;
  const columns = 4;
  const posePaths = {
    left: [0, 1, 2, 3, 4, 5],
    right: [0, 6, 7, 8, 9, 10],
    up: [0, 6, 11, 12, 13, 14],
    down: [0, 15, 16, 17, 18, 19],
  };
  const labels = { front: '正视', left: '向左看', right: '向右看', up: '向上看', down: '向下看' };
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const previous = document.createElement('canvas');
  previous.width = previous.height = tileSize;
  const previousDrawing = previous.getContext('2d');
  const frames = new Image();
  const hero = portrait.closest('.hero-main');
  const deadZone = 0.16;
  const fadeDuration = 115;
  let pose = 0;
  let direction = 'front';
  let preferredAxis = 'horizontal';
  let animation = 0;
  let begin = 0;
  let touchId = null;

  function drawPose(opacity) {
    drawing.globalAlpha = opacity;
    drawing.drawImage(frames, pose % columns * tileSize, Math.floor(pose / columns) * tileSize,
      tileSize, tileSize, 0, 0, tileSize, tileSize);
    drawing.globalAlpha = 1;
  }

  function crossfade(time) {
    const progress = Math.min(1, Math.max(0, (time - begin) / fadeDuration));
    drawing.drawImage(previous, 0, 0);
    drawPose(1 - (1 - progress) ** 2);
    animation = progress < 1 ? requestAnimationFrame(crossfade) : 0;
  }

  function selectPose(horizontal, vertical) {
    const horizontalDistance = Math.abs(horizontal);
    const verticalDistance = Math.abs(vertical);
    const inCenter = Math.max(horizontalDistance, verticalDistance) <= deadZone;
    if (horizontalDistance > verticalDistance + 0.1) preferredAxis = 'horizontal';
    if (verticalDistance > horizontalDistance + 0.1) preferredAxis = 'vertical';

    const value = preferredAxis === 'horizontal' ? horizontal : vertical;
    const targetDirection = inCenter ? 'front' : preferredAxis === 'horizontal'
      ? (value < 0 ? 'left' : 'right') : (value < 0 ? 'up' : 'down');
    const path = posePaths[targetDirection];
    const strength = Math.min(1, Math.max(0, (Math.abs(value) - deadZone) / (1 - deadZone)));
    const targetPose = path?.[Math.round(strength * (path.length - 1))] ?? 0;
    const facing = targetPose === 0 ? 'front' : targetDirection;
    if (direction !== facing) {
      portraitMedia.setAttribute('aria-label', `3D 汉堡小人，${labels[facing]}`);
      direction = facing;
    }
    if (pose === targetPose) return;

    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    pose = targetPose;
    if (reducedMotion.matches || !previousDrawing) {
      drawPose(1);
      return;
    }
    previousDrawing.drawImage(canvas, 0, 0);
    begin = performance.now();
    animation = requestAnimationFrame(crossfade);
  }

  function lookAt(event) {
    const bounds = portraitMedia.getBoundingClientRect();
    selectPose(
      (event.clientX - bounds.left - bounds.width / 2) / (bounds.width * 0.42),
      (event.clientY - bounds.top - bounds.height / 2) / (bounds.height * 0.42),
    );
  }

  frames.src = canvas.dataset.frames;
  frames.decode().then(() => {
    drawPose(1);
    portrait.classList.add('is-rendered');
    portrait.tabIndex = 0;

    hero.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen' || event.pointerId === touchId) lookAt(event);
    });
    hero.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') selectPose(0, 0);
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
      selectPose(0, 0);
    });
    portrait.addEventListener('keydown', event => {
      const point = arrows[event.key] ?? (event.key === 'Home' || event.key === 'Escape' ? [0, 0] : null);
      if (!point) return;
      event.preventDefault();
      selectPose(...point);
    });
    portrait.addEventListener('blur', () => selectPose(0, 0));
  }).catch(() => {});
}

initPortrait();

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
