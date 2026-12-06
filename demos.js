'use strict';

const width = 1120;
const height = 630;
const clamp = value => Math.min(1, Math.max(0, value));
const interpolate = (from, to, amount) => from + (to - from) * amount;
const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
const span = (time, start, end) => smooth((time - start) / (end - start));

function rect(context, x, y, w, h, radius, fill, stroke) {
  context.beginPath();
  context.roundRect(x, y, w, h, radius);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = 1; context.stroke(); }
}

function text(context, string, x, y, options = {}) {
  const { size = 24, color = '#f3f2ed', align = 'left', weight = 520 } = options;
  context.font = `${weight} ${size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillText(string, x, y);
}

function alpha(context, opacity, paint) {
  context.save();
  context.globalAlpha *= clamp(opacity);
  paint();
  context.restore();
}

function circle(context, x, y, radius, fill, stroke) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = 1; context.stroke(); }
}

function stage(context, bright, dark) {
  const gradient = context.createRadialGradient(810, 55, 70, 750, 200, 970);
  gradient.addColorStop(0, bright);
  gradient.addColorStop(1, dark);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function album(context, x, y, size, hue, index) {
  const gradient = context.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, `hsl(${hue},54%,63%)`);
  gradient.addColorStop(1, `hsl(${hue},45%,22%)`);
  rect(context, x, y, size, size, size * .045, gradient, '#ffffff2c');
  circle(context, x + size * .52, y + size * .51, size * .33, '#191211', '#ffe6c94d');
  circle(context, x + size * .52, y + size * .51, size * .24, '', '#ffe6c94d');
  circle(context, x + size * .52, y + size * .51, size * .075, `hsl(${hue},65%,74%)`);
  text(context, `0${index}`, x + size * .1, y + size * .89, { size: size * .095, color: '#fff3e6' });
}

function controls(context, progress) {
  rect(context, 86, 535, 948, 2, 1, '#ffffff25');
  rect(context, 86, 535, 948 * progress, 2, 1, '#ffc79a');
  text(context, 'Ⅱ', 560, 577, { size: 30, align: 'center', color: '#f6d9c1' });
}

function player(context, time, duration) {
  stage(context, '#5a3225', '#120b0a');
  const shift = span(time, 1.1, 2.85) * (1 - span(time, 5.9, 7.75));
  const cross = span(time, 1.65, 3) * (1 - span(time, 5.7, 7.12));
  const fade = 1 - cross;
  text(context, shift > .55 ? '全屏歌词' : '专辑列表', 86, 68, { size: 21, color: '#ddb098' });
  const colors = [171, 41, 309, 19, 229, 128, 43];
  for (const [index, hue] of colors.entries()) {
    if (index === 3) continue;
    alpha(context, fade * .7, () => album(context, 105 + 137 * index, 254, 100, hue, index + 1));
  }
  const center = interpolate(560, 912, shift);
  const size = interpolate(173, 186, shift);
  album(context, center - size / 2, 303 - size / 2, size, 19, 4);
  alpha(context, cross, () => {
    text(context, '别让风停下', interpolate(112, 150, cross), 288, { size: 72, weight: 730, color: '#ffe6d0' });
    text(context, '再往前一点', 153, 374, { size: 33, color: '#d49d84' });
  });
  controls(context, time / duration);
}

function lyrics(context, time, duration) {
  stage(context, '#4c2e26', '#130b0b');
  const move = span(time, 2.1, 3.05);
  const change = span(time, 5.15, 6.1);
  text(context, change > .6 ? '下一句' : '同一句 · 续行', 86, 70, { size: 21, color: '#ddb098' });
  const lines = ['沿着长长的海岸', '等一阵暖风穿过', '把夜色吹得很轻'];
  context.save();
  context.beginPath();
  context.rect(130, 173, 880, 180);
  context.clip();
  alpha(context, 1 - change, () => {
    for (const [index, line] of lines.entries()) {
      const baseline = 220 + 88 * (index - move);
      text(context, line, 560, baseline, { size: 62, weight: 700, align: 'center', color: '#e5a17d' });
      const sung = clamp((time - index * 1.4) / 1.8);
      context.save();
      context.beginPath();
      context.rect(335, baseline - 47, 445 * sung, 94);
      context.clip();
      text(context, line, 560, baseline, { size: 62, weight: 700, align: 'center', color: '#ffebd2' });
      context.restore();
    }
  });
  alpha(context, change, () => text(context, '继续往前走', 560, 255, { size: 68, weight: 700, align: 'center', color: '#ffebd2' }));
  alpha(context, 1 - change, () => text(context, '继续往前走', 560, 425, { align: 'center', size: 30, color: '#ce997d' }));
  controls(context, time / duration);
}

function symbols(context, time) {
  stage(context, '#34283a', '#111014');
  const cards = [
    { name: '弹跳', x: 268, color: '#edb9d2' },
    { name: '摇摆', x: 560, color: '#dcc9fa' },
    { name: '按图层出现', x: 852, color: '#f7cdc4' },
  ];
  for (const [index, card] of cards.entries()) {
    rect(context, card.x - 122, 140, 244, 332, 23, '#fff2ff0a', '#eee0ff28');
    const cycle = (time * .62) % 1;
    text(context, card.name, card.x, 424, { align: 'center', color: '#e9dce8' });
    context.save();
    context.translate(card.x, 278 - (index === 0 ? Math.sin(Math.PI * cycle) ** 2 * 66 : 0));
    if (index === 1) context.rotate(Math.sin(cycle * Math.PI * 4) * .37 * (1 - cycle));
    if (index === 2) {
      for (let layer = 0; layer < 3; layer++) {
        const visible = span(cycle, layer * .14, layer * .14 + .28);
        alpha(context, visible, () => rect(context, -52 + layer * 11, 31 - layer * 31 + (1 - visible) * 35, 104 - layer * 22, 20, 7, card.color));
      }
    } else if (index === 0) {
      circle(context, 0, 0, 48, card.color, '#ffffffaa');
    } else {
      rect(context, -43, -45, 86, 90, 19, card.color, '#ffffffaa');
      circle(context, 0, 2, 15, '#302236');
    }
    context.restore();
  }
}

function character(context, time) {
  stage(context, '#213e35', '#09130e');
  const targets = [240, 560, 880];
  const yaw = -1 + span(time, 1, 2.4) + span(time, 3.8, 5.2) - span(time, 6.9, 8.3);
  const respond = span(time, 2.55, 3) * (1 - span(time, 3.65, 4.05)) + span(time, 5.45, 5.95) * (1 - span(time, 6.55, 7));
  const face = context.createRadialGradient(505, 223, 20, 560, 298, 149);
  face.addColorStop(0, '#e1f7ea');
  face.addColorStop(.45, '#8ab39f');
  face.addColorStop(1, '#38554a');
  circle(context, 560, 295, 140, face, '#bbe7d080');
  const expressionSize = 53 - 40 * respond;
  for (const side of [-1, 1]) {
    const gazeX = 560 + yaw * 56 + side * 35;
    rect(context, gazeX - 9, 277 - expressionSize / 2, 18, expressionSize, 8, '#142920');
  }
  for (const [index, label] of ['左侧声源', '中央声源', '右侧声源'].entries()) {
    const active = 1 - Math.min(1, Math.abs(yaw + 1 - index));
    circle(context, targets[index], 493, 12 + active * 6, active > .55 ? '#d0f4bd' : '#527564');
    text(context, label, targets[index], 542, { align: 'center', size: 20, color: active > .55 ? '#e1efe2' : '#a7b8ae' });
  }
  text(context, respond > .4 ? '回应' : '聆听', 560, 94, { align: 'center', size: 24, color: '#d1efdb' });
}

function games(context, time) {
  stage(context, '#452232', '#120d17');
  const selected = span(time, 1.35, 2.8) * (1 - span(time, 6.15, 7.35));
  const pressed = span(time, .93, 1.16) * (1 - span(time, 1.17, 1.42));
  alpha(context, 1 - selected, () => {
    rect(context, 623, 157, 360, 320, 23, '#3b2a52', '#b59bc865');
    text(context, '寻宝', 803, 411, { size: 46, align: 'center', color: '#f6c8e5' });
    circle(context, 803, 267, 64, '#695284', '#c798d2b2');
  });
  const left = interpolate(137 + pressed * 11, 52, selected);
  const top = interpolate(157 + pressed * 12, 67, selected);
  const cardWidth = interpolate(360 - pressed * 22, 1016, selected);
  const cardHeight = interpolate(320 - pressed * 24, 485, selected);
  rect(context, left, top, cardWidth, cardHeight, 22, '#30202f', '#ffd0e979');
  context.save();
  context.beginPath();
  context.roundRect(left, top, cardWidth, cardHeight, 22);
  context.clip();
  for (let stripe = 0; stripe < 13; stripe++) {
    const offset = stripe * 16 + (time * 92 * selected) % 16;
    context.strokeStyle = stripe % 3 ? '#f09bb24f' : '#ffc7d6';
    context.lineWidth = stripe % 3 ? 2 : 4;
    context.beginPath();
    context.moveTo(left + cardWidth * .67, top + cardHeight * .22);
    context.lineTo(left + cardWidth * .1 + offset * 1.7, top + cardHeight);
    context.stroke();
  }
  text(context, '赛车', left + cardWidth * .16, top + cardHeight * .29, { size: interpolate(40, 87, selected), weight: 700, color: '#fae1e9' });
  alpha(context, selected, () => text(context, '进入游戏', left + cardWidth * .16, top + cardHeight * .56, { size: 30, color: '#ffd4e2' }));
  context.restore();
}

function developer(context, time) {
  stage(context, '#2d4261', '#0a1019');
  const panel = span(time, 1.25, 2.55) * (1 - span(time, 5.85, 7.1));
  const confirm = span(time, 3.9, 4.8) * (1 - span(time, 5.25, 5.9));
  rect(context, 116, 91, 888, 447, 21, '#101a2a', '#b3c9ee63');
  text(context, '我的小程序', 163, 146, { size: 30, color: '#e2edff' });
  for (let row = 0; row < 3; row++) {
    rect(context, 161, 201 + row * 83, 790, 60, 9, row === 1 && panel > .1 ? '#3d5878' : '#23334a');
    text(context, `项目 ${row + 1}`, 190, 230 + row * 83, { size: 22, color: '#e2edff' });
  }
  const x = interpolate(893, 688, panel);
  alpha(context, panel, () => {
    rect(context, x, 173, 271, 310, 13, '#dbe5f7', '#e7f2ff');
    text(context, '项目设置', x + 24, 220, { size: 27, color: '#162b48' });
    rect(context, x + 23, 264, 222, 9, 4, '#97aeca');
    rect(context, x + 23, 302, 176, 9, 4, '#97aeca');
    rect(context, x + 23, 397, 113, 49, 9, '#344f78');
    text(context, confirm > .65 ? '已保存' : '保存', x + 79, 422, { size: 20, align: 'center' });
  });
}

const archives = document.querySelector('[data-demo="story"]') ? ['story.webp', 'scene-one.webp', 'character.webp', 'scene-three.webp'].map(filename => {
  const image = new Image();
  image.src = filename;
  return image;
}) : [];

function story(context, time) {
  stage(context, '#312324', '#0f0b0d');
  const segment = Math.min(archives.length - 1, Math.floor(time / 2.4));
  const previous = Math.max(0, segment - 1);
  const amount = segment === 0 ? 1 : span(time - segment * 2.4, 0, .5);
  for (const [index, visibility] of [[previous, 1 - amount], [segment, amount]]) {
    const image = archives[index];
    if (!image.naturalWidth || !visibility) continue;
    const scale = Math.min(872 / image.naturalWidth, 468 / image.naturalHeight);
    const imageWidth = image.naturalWidth * scale;
    const imageHeight = image.naturalHeight * scale;
    alpha(context, visibility, () => context.drawImage(image, (width - imageWidth) / 2, (552 - imageHeight) / 2, imageWidth, imageHeight));
  }
  text(context, segment === 2 ? '牛轰轰 · 表情板' : '第一季 · 场景设定', 560, 566, { align: 'center', color: '#eaccbd', size: 23 });
}

const scenes = {
  player: { duration: 8.5, draw: player },
  lyrics: { duration: 7.2, draw: lyrics },
  symbols: { duration: 6.45, draw: symbols },
  character: { duration: 9, draw: character },
  games: { duration: 8, draw: games },
  developer: { duration: 7.6, draw: developer },
  story: { duration: 9.6, draw: story },
};

function setupPlayer(root) {
  const scene = scenes[root.dataset.demo];
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!scene || !context) return;
  const playback = root.querySelector('[data-toggle]');
  const start = root.querySelector('[data-start]');
  const range = root.querySelector('[data-seek]');
  const clock = root.querySelector('[data-clock]');
  let position = 0;
  let animation = 0;
  let lastTime = 0;
  const timecode = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, '0')}`;

  function paint() {
    scene.draw(context, position, scene.duration);
    range.value = position / scene.duration * 100;
    range.setAttribute('aria-valuetext', `${timecode(position)} / ${timecode(scene.duration)}`);
    clock.textContent = `${timecode(position)} / ${timecode(scene.duration)}`;
  }

  function pause() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    start.hidden = false;
    playback.textContent = position >= scene.duration ? '播放' : position ? '继续播放' : '播放';
  }

  function advance(time) {
    position = Math.min(scene.duration, position + (time - lastTime) / 1000);
    lastTime = time;
    paint();
    if (position < scene.duration) animation = requestAnimationFrame(advance);
    else pause();
  }

  function play() {
    if (position >= scene.duration) position = 0;
    if (animation) return;
    lastTime = performance.now();
    animation = requestAnimationFrame(advance);
    start.hidden = true;
    playback.textContent = '暂停';
  }

  playback.addEventListener('click', () => { if (animation) pause(); else play(); });
  start.addEventListener('click', play);
  root.querySelector('[data-reset]').addEventListener('click', () => { position = 0; paint(); play(); });
  range.addEventListener('input', () => {
    position = Number(range.value) / 100 * scene.duration;
    paint();
    if (!animation) pause();
  });
  if (root.dataset.demo === 'story') for (const image of archives) image.addEventListener('load', paint);
  paint();
  return pause;
}

const demoPauses = new Map([...document.querySelectorAll('.demo-player')].map(player => [player, setupPlayer(player)]));
const playlist = [...document.querySelectorAll('[data-panel]')];
const clipButtons = [...document.querySelectorAll('[data-clip]')];

for (const start of document.querySelectorAll('[data-video-start]')) {
  const video = start.closest('.player-stage').querySelector('video');
  start.hidden = false;
  start.addEventListener('click', () => video.play().catch(() => { start.hidden = false; }));
  video.addEventListener('playing', () => { start.hidden = true; });
  video.addEventListener('pause', () => { start.hidden = false; });
  video.addEventListener('ended', () => { start.hidden = false; });
}

function pauseMedia(panel) {
  panel.querySelector('video')?.pause();
  demoPauses.get(panel.querySelector('.demo-player'))?.();
}

function selectClip(key) {
  for (const panel of playlist) {
    panel.hidden = panel.dataset.panel !== key;
    if (panel.hidden) pauseMedia(panel);
  }
  for (const button of clipButtons) button.setAttribute('aria-pressed', String(button.dataset.clip === key));
}

for (const button of clipButtons) button.addEventListener('click', () => selectClip(button.dataset.clip));
selectClip('0');
document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const panel of playlist) pauseMedia(panel);
});

const chapterLinks = [...document.querySelectorAll('.case-nav a')];
window.addEventListener('scroll', () => {
  const current = chapterLinks.findLast(link => document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= innerHeight * .32);
  for (const link of chapterLinks) {
    if (link === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { passive: true });
