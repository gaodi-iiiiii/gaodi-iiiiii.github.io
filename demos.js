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

function selectClip(key) {
  for (const panel of panels) {
    panel.hidden = panel.dataset.panel !== key;
    if (panel.hidden) panel.querySelector('video').pause();
  }
  for (const button of clipButtons) button.setAttribute('aria-pressed', String(button.dataset.clip === key));
}

for (const button of clipButtons) button.addEventListener('click', () => selectClip(button.dataset.clip));
selectClip('0');
document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const panel of panels) panel.querySelector('video').pause();
});

const chapterLinks = [...document.querySelectorAll('.case-nav a')];
window.addEventListener('scroll', () => {
  const current = chapterLinks.findLast(link => document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= innerHeight * .32);
  for (const link of chapterLinks) {
    if (link === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { passive: true });
