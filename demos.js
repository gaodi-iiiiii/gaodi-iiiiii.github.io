'use strict';

const panels = [...document.querySelectorAll('[data-panel]')];
const clipButtons = [...document.querySelectorAll('[data-clip]')];

for (const start of document.querySelectorAll('[data-video-start]')) {
  const video = start.closest('.player-stage').querySelector('video');
  start.hidden = false;
  start.addEventListener('click', () => video.play().catch(() => { start.hidden = false; }));
  video.addEventListener('playing', () => { start.hidden = true; });
  video.addEventListener('pause', () => { start.hidden = false; });
  video.addEventListener('ended', () => { start.hidden = false; });
}

function selectClip(key, play = false) {
  let selected;
  for (const panel of panels) {
    panel.hidden = panel.dataset.panel !== key;
    const video = panel.querySelector('video');
    if (panel.hidden) video?.pause();
    else selected = video;
  }
  for (const button of clipButtons) button.setAttribute('aria-pressed', String(button.dataset.clip === key));
  if (play && selected) selected.play().catch(() => {});
}

for (const button of clipButtons) button.addEventListener('click', () => selectClip(button.dataset.clip, true));
const mediaOptions = document.querySelector('.media-options');
if (mediaOptions) mediaOptions.hidden = false;
const firstVideo = panels[0]?.querySelector('video');
const autoplay = firstVideo && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (autoplay) firstVideo.muted = true;
selectClip('0', autoplay);

const fullPacks = new Map();

async function mediaBytes(pack, offset, length) {
  if (fullPacks.has(pack)) return (await fullPacks.get(pack)).slice(offset, offset + length);
  const end = offset + length - 1;
  const response = await fetch(pack, { headers: { Range: `bytes=${offset}-${end}` } });
  if (response.status === 206) return response.arrayBuffer();
  if (!response.ok) throw new Error('Media unavailable');
  let full = fullPacks.get(pack);
  if (!full) {
    full = response.arrayBuffer().catch(error => {
      fullPacks.delete(pack);
      throw error;
    });
    fullPacks.set(pack, full);
  }
  return (await full).slice(offset, offset + length);
}

async function loadAsset(card) {
  const retry = card.querySelector('[data-asset-retry]');
  const media = card.querySelector('img, video');
  const { pack, offset, length, type } = card.dataset;
  retry.hidden = true;
  try {
    const bytes = await mediaBytes(pack, Number(offset), Number(length));
    if (bytes.byteLength !== Number(length)) throw new Error('Incomplete asset');
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    media.src = url;
    const link = card.querySelector('[data-asset-link]');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    media.hidden = false;
  } catch {
    retry.hidden = false;
  }
}

const assetObserver = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (isIntersecting) {
      assetObserver.unobserve(target);
      loadAsset(target);
    }
  }
}, { rootMargin: '220px 0px' });

for (const group of document.querySelectorAll('.asset-group')) {
  const cards = group.querySelectorAll('[data-pack]');
  for (const card of cards) {
    const retry = card.querySelector('[data-asset-retry]');
    retry.addEventListener('click', () => loadAsset(card));
  }
  group.addEventListener('toggle', () => {
    for (const card of cards) {
      if (!group.open) assetObserver.unobserve(card);
      else if (card.querySelector('[data-asset-link]:not([href])')) assetObserver.observe(card);
    }
    if (!group.open) for (const video of group.querySelectorAll('video')) video.pause();
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const video of document.querySelectorAll('video')) video.pause();
});

const chapterLinks = [...document.querySelectorAll('.case-nav a')];
window.addEventListener('scroll', () => {
  const current = chapterLinks.findLast(link => document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= innerHeight * .32);
  for (const link of chapterLinks) {
    if (link === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { passive: true });
