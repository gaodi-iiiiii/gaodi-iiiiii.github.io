'use strict';

function initPortrait() {
  const portrait = document.querySelector('#portrait');
  const portraitMedia = portrait.querySelector('.portrait-media');
  const canvas = document.querySelector('#portrait-canvas');
  const drawing = canvas.getContext('2d', { alpha: false });
  if (!drawing) return () => {};

  const tileSize = 480;
  const firstTransitionTile = 101;
  const frameDuration = 1000 / 60;
  const centerDwell = 65;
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
  const connections = [];

  function connect(path) {
    for (let i = 1; i < path.length; i++) {
      const before = path[i - 1];
      const after = path[i];
      (connections[before] ??= new Set()).add(after);
      (connections[after] ??= new Set()).add(before);
    }
  }

  for (const { path } of Object.values(tracks)) connect(path);

  function pathTo(from, to) {
    const queue = [from];
    const previous = new Map([[from, null]]);
    for (const current of queue) {
      if (current === to) break;
      for (const next of connections[current]) {
        if (previous.has(next)) continue;
        previous.set(next, current);
        queue.push(next);
      }
    }
    const path = [];
    for (let current = to; current !== from; current = previous.get(current)) path.push(current);
    return path.reverse();
  }

  const arrows = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = new Image();
  const transitions = new Image();
  const hero = portrait.closest('.hero');
  let current = 0;
  let goal = 0;
  let route = [];
  let routePosition = 0;
  let preferredAxis = 'horizontal';
  let animationFrame = 0;
  let nextFrameTime = 0;
  let centerTime = 0;
  let label = '正视';
  let pointer = null;
  let touchId = null;
  let ready = false;
  let careerGaze = null;

  function drawPose() {
    const isTransition = current >= firstTransitionTile;
    const atlas = isTransition ? transitions : frames;
    const columns = isTransition ? 8 : 10;
    const tile = isTransition ? current - firstTransitionTile : current;
    drawing.drawImage(atlas, tile % columns * tileSize, Math.floor(tile / columns) * tileSize,
      tileSize, tileSize, 0, 0, canvas.width, canvas.height);

    const nextLabel = facing.get(current) ?? '正视';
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
    const depth = minimum + Math.round(strength * (path.length - 1 - minimum));
    const target = path[depth];
    if (target === goal) return;
    goal = target;
    route = pathTo(current, goal);
    routePosition = 0;
  }

  function pointAt([x, y], time) {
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
      if (goal !== 0 && !centerTime) centerTime = time + centerDwell;
      return;
    }
    centerTime = 0;
    const direction = across ? (value < 0 ? 'left' : 'right') : (value < 0 ? 'up' : 'down');
    const strength = Math.min(1, (Math.abs(value) - deadZone) / (1 - deadZone));
    setGoal(direction, strength);
  }

  function render(time) {
    animationFrame = 0;
    if (pointer) {
      pointAt(pointer, time);
      pointer = null;
    }
    if (centerTime && time >= centerTime) {
      centerTime = 0;
      setGoal('front');
    }

    if (current !== goal) {
      if (reducedMotion.matches) {
        current = goal;
        drawPose();
      } else if (time + 0.8 >= nextFrameTime) {
        current = route[routePosition++];
        drawPose();
        nextFrameTime = nextFrameTime
          ? Math.max(nextFrameTime + frameDuration, time + frameDuration / 2)
          : time + frameDuration;
      }
    }

    if (current === goal) nextFrameTime = 0;
    if (current !== goal || centerTime) queuePose();
  }

  function lookAt(event) {
    if (careerGaze) return;
    pointer = [event.clientX, event.clientY];
    queuePose();
  }

  function aim(direction) {
    pointer = null;
    centerTime = 0;
    setGoal(direction);
    queuePose();
  }

  frames.src = canvas.dataset.frames;
  transitions.src = canvas.dataset.transitions;
  Promise.all([frames.decode(), transitions.decode().then(() => true, () => false)]).then(([, hasTransitions]) => {
    if (hasTransitions) {
      // Direct looks use the matching transition in the original video.
      connect([31, ...tileRange(101, 113), 32]);
      connect([71, ...tileRange(114, 152), 100]);
      for (const tile of tileRange(101, 107)) facing.set(tile, '向左看');
      for (const tile of tileRange(114, 127)) facing.set(tile, '向上看');
      for (const tile of tileRange(144, 152)) facing.set(tile, '向下看');
    }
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
