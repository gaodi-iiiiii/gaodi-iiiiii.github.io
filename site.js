'use strict';

const introModes = {
  now: {
    title: '智能座舱交互动效设计师',
    text: '现任职于理想汽车。我设计车载界面的动态反馈、实时角色和跨屏交互。',
    portrait: '交互肖像 · 随指针转向',
    tint: [226, 231, 217],
    shape: 0,
  },
  path: {
    title: '从二维动画到智能座舱',
    text: '从角色和镜头叙事起步，在互联网产品中做交互动效，再进入智能座舱。',
    portrait: '交互肖像 · 动作与朝向',
    tint: [231, 204, 187],
    shape: 0.45,
  },
  practice: {
    title: '把系统状态变成可理解的反馈',
    text: '从触发、状态和打断入手，用原型验证运动规则，再与研发一起走查。',
    portrait: '交互肖像 · 运动规则',
    tint: [208, 232, 185],
    shape: 1,
  },
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const portrait = document.querySelector('#portrait');
const portraitLabel = document.querySelector('#portrait-label');
const intro = document.querySelector('.intro');
const introButtons = [...document.querySelectorAll('[data-intro]')];
const canvas = document.querySelector('#portrait-canvas');
const drawing = canvas.getContext('2d');
const pointCount = 2200;
const sphere = Array.from({ length: pointCount }, (_, index) => {
  const height = 1 - (index + 0.5) * 2 / pointCount;
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const ring = Math.sqrt(1 - height * height);
  return { x: ring * Math.cos(angle), y: height, z: ring * Math.sin(angle) };
});

let mode = introModes.now;
let paintedTint = [...mode.tint];
let deformation = mode.shape;
let width = 0;
let height = 0;
let visible = true;
let frame = 0;
let aimX = -.47;
let aimY = -.08;
let yaw = aimX;
let pitch = aimY;

function renderPortrait(time) {
  if (!drawing || !width || !height) return;
  const movement = reducedMotion.matches ? 1 : .085;
  yaw += (aimX - yaw) * movement;
  pitch += (aimY - pitch) * movement;
  deformation += (mode.shape - deformation) * movement;
  paintedTint = paintedTint.map((channel, index) => channel + (mode.tint[index] - channel) * movement);

  const radius = Math.min(width * .376, height * .418);
  const centerX = width * .515;
  const centerY = height * .49;
  const idle = reducedMotion.matches ? 0 : Math.sin(time / 1900) * .07;
  const spin = yaw + idle;
  const tilt = pitch + idle * .4;
  const cosX = Math.cos(tilt);
  const sinX = Math.sin(tilt);
  const cosY = Math.cos(spin);
  const sinY = Math.sin(spin);
  const shellRadius = radius * (1 - deformation * .038);
  const tint = paintedTint.map(Math.round);

  drawing.clearRect(0, 0, width, height);

  const aura = drawing.createRadialGradient(centerX, centerY, radius * .37, centerX, centerY, radius * 1.52);
  aura.addColorStop(0, `rgba(${tint.join(',')},.13)`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  drawing.fillStyle = aura;
  drawing.fillRect(0, 0, width, height);

  drawing.save();
  drawing.translate(centerX, centerY);
  drawing.rotate(-.15 + spin * .23);
  drawing.strokeStyle = 'rgba(210,220,192,.23)';
  drawing.lineWidth = 1;
  drawing.beginPath();
  drawing.ellipse(0, 0, radius * 1.49, radius * (.36 + deformation * .10), 0, Math.PI * .12, Math.PI * 1.93);
  drawing.stroke();
  drawing.strokeStyle = 'rgba(216,222,202,.12)';
  drawing.beginPath();
  drawing.ellipse(0, 0, radius * 1.52, radius * (.41 + deformation * .10), 0, Math.PI * 1.04, Math.PI * 1.72);
  drawing.stroke();
  drawing.restore();

  const highlightX = centerX - radius * .37 + spin * radius * .18;
  const highlightY = centerY - radius * .49;
  const body = drawing.createRadialGradient(highlightX, highlightY, 0, centerX, centerY, radius * .96);
  body.addColorStop(0, `rgba(${tint.join(',')},.36)`);
  body.addColorStop(.49, 'rgba(37,40,38,.98)');
  body.addColorStop(.92, 'rgba(8,10,9,.99)');
  body.addColorStop(1, 'rgba(2,3,2,1)');
  drawing.fillStyle = body;
  drawing.beginPath();
  drawing.ellipse(centerX, centerY, shellRadius, radius, 0, 0, Math.PI * 2);
  drawing.fill();

  for (const point of sphere) {
    const turnedX = point.x * cosY + point.z * sinY;
    const turnedZ = point.z * cosY - point.x * sinY;
    const turnedY = point.y * cosX - turnedZ * sinX;
    const depth = point.y * sinX + turnedZ * cosX;
    if (depth <= -.035) continue;

    const ridge = Math.sin(point.y * 26 + point.x * 7 + deformation * 4);
    const stretch = 1 + ridge * deformation * .017;
    const size = radius * (.005 + Math.max(0, depth) * .0055);
    const lit = Math.max(0, -.5 * turnedX - .53 * turnedY + .38 * depth);
    const x = centerX + turnedX * shellRadius * stretch;
    const y = centerY + turnedY * radius * stretch;
    const eye = point.z > .7 && Math.abs(Math.abs(point.x) - .255) < .08 && Math.abs(point.y + .095) < .12;
    const opacity = eye ? .04 : .18 + lit * .58 + (ridge + 1) * .045;
    drawing.fillStyle = `rgba(${tint.join(',')},${opacity})`;
    drawing.beginPath();
    drawing.arc(x, y, size, 0, Math.PI * 2);
    drawing.fill();
  }

  for (const direction of [-1, 1]) {
    const gaze = direction * .253;
    const front = .954;
    const turnedX = gaze * cosY + front * sinY;
    const turnedZ = front * cosY - gaze * sinY;
    const turnedY = -.095 * cosX - turnedZ * sinX;
    const depth = -.095 * sinX + turnedZ * cosX;
    if (depth <= .18) continue;
    const blink = reducedMotion.matches ? 1 : Math.max(.22, 1 - Math.exp(-Math.pow(((time % 5700) - 5300) / 50, 2)) * .8);
    drawing.fillStyle = 'rgba(3,5,4,.91)';
    drawing.beginPath();
    drawing.ellipse(centerX + turnedX * radius, centerY + turnedY * radius, radius * .057 * depth, radius * .108 * blink, spin * .2, 0, Math.PI * 2);
    drawing.fill();
    drawing.strokeStyle = 'rgba(234,253,208,.82)';
    drawing.lineWidth = Math.max(1, radius * .007);
    drawing.beginPath();
    drawing.ellipse(centerX + turnedX * radius, centerY + turnedY * radius, radius * .035 * depth, radius * .073 * blink, spin * .2, .6, 2.6);
    drawing.stroke();
  }
}

function tick(time) {
  frame = 0;
  renderPortrait(time);
  if (visible && !reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(tick);
}

function queuePortrait() {
  if (!frame && visible && !document.hidden && drawing) frame = requestAnimationFrame(tick);
}

function updateCanvas() {
  if (!drawing) return;
  const bounds = portrait.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  drawing.setTransform(scale, 0, 0, scale, 0, 0);
  portrait.classList.add('is-rendered');
  renderPortrait(performance.now());
  queuePortrait();
}

function handlePointer(event) {
  if (reducedMotion.matches || (event.pointerType === 'touch' && !event.buttons)) return;
  const bounds = portrait.getBoundingClientRect();
  const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));
  aimX = clamp(((event.clientX - bounds.left) / bounds.width - .51) * 1.63, .77);
  aimY = clamp(((event.clientY - bounds.top) / bounds.height - .49) * -1.22, .52);
  queuePortrait();
}

if (drawing) {
  new ResizeObserver(updateCanvas).observe(portrait);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) queuePortrait();
  }).observe(portrait);
  document.querySelector('.hero-main').addEventListener('pointermove', handlePointer, { passive: true });
  portrait.addEventListener('pointerdown', handlePointer, { passive: true });
  document.querySelector('.hero-main').addEventListener('pointerleave', () => {
    aimX = -.47;
    aimY = -.08;
  });
  document.addEventListener('visibilitychange', queuePortrait);
  reducedMotion.addEventListener('change', queuePortrait);
}

for (const button of introButtons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    mode = introModes[button.dataset.intro];
    for (const candidate of introButtons) candidate.setAttribute('aria-pressed', String(candidate === button));
    document.querySelector('#intro-role').textContent = mode.title;
    document.querySelector('#intro-text').textContent = mode.text;
    portraitLabel.textContent = mode.portrait;
    portrait.dataset.mode = button.dataset.intro;
    intro.classList.remove('is-moving');
    requestAnimationFrame(() => intro.classList.add('is-moving'));
    queuePortrait();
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
