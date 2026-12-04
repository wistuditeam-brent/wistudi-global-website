/* Homepage tutorial video gallery. Reuses the published, optimised Demo Day assets.
   Add the Flow media to videos.flow when approved. Nothing autoplays. */
(() => {
  'use strict';

  const root = document.getElementById('video-tutorials');
  if (!root) return;

  const videos = {
    'xp-video': {
      src: '/assets/videos/demo-day-2026/xp-videos-v2.mp4',
      poster: '/assets/images/demo-day-2026/videos/xp-videos-v2.webp',
      captions: ''
    },
    'flipbook': {
      src: '/assets/videos/demo-day-2026/Flipbooks.mp4',
      poster: '/assets/images/demo-day-2026/videos/flipbooks-v1.webp',
      captions: ''
    },
    // Not yet released. No playable control or broken file request is shown.
    'flow': { src: '', poster: '', captions: '' }
  };

  const stage = root.querySelector('.ws-tour-stage');
  const placeholder = root.querySelector('.ws-tour-stage-placeholder');
  const poster = root.querySelector('.ws-tour-feature-poster');
  const playButton = root.querySelector('.ws-tour-main-play');
  const status = root.querySelector('.ws-tour-playback-status');
  const video = root.querySelector('.ws-tour-video');
  const selectedLabel = root.querySelector('[data-tour-current]');
  const title = root.querySelector('[data-tour-feature-title]');
  const description = root.querySelector('[data-tour-feature-description]');
  const cards = [...root.querySelectorAll('.ws-tour-card')];
  const track = root.querySelector('.ws-tour-track');
  const prev = root.querySelector('[data-tour-prev]');
  const next = root.querySelector('[data-tour-next]');
  if (![stage, placeholder, poster, playButton, status, video, selectedLabel, title, description, track, prev, next].every(Boolean) || !cards.length) return;

  let active = '';
  let generation = 0;

  const choose = card => {
    if (!card || card.disabled || !Object.prototype.hasOwnProperty.call(videos, card.dataset.tourId)) return;
    const id = card.dataset.tourId;
    const item = videos[id];
    generation++;
    active = id;
    cards.forEach(button => button.setAttribute('aria-pressed', String(button === card)));

    const newTitle = card.querySelector('.ws-tour-card-title')?.textContent?.trim() || '';
    const newDescription = card.querySelector('.ws-tour-card-description')?.textContent?.trim() || '';
    title.textContent = newTitle;
    description.textContent = newDescription;
    selectedLabel.textContent = newTitle;

    // Stop and unload the old clip before selecting the next one.
    video.pause();
    video.removeAttribute('src');
    video.querySelectorAll('track').forEach(node => node.remove());
    video.load();
    video.hidden = true;
    status.hidden = true;

    const available = Boolean(item.src && item.poster);
    placeholder.hidden = available;
    poster.hidden = !available;
    playButton.hidden = !available;
    stage.classList.toggle('ws-tour-has-video', available);

    if (available) {
      poster.src = item.poster;
      video.poster = item.poster;
      video.setAttribute('aria-label', newTitle);
    } else {
      poster.removeAttribute('src');
      video.removeAttribute('poster');
    }
  };

  playButton.addEventListener('click', async () => {
    const item = videos[active];
    if (!item?.src) return;
    const token = generation;
    playButton.hidden = true;
    poster.hidden = true;
    status.hidden = true;
    video.hidden = false;
    video.src = item.src;
    video.poster = item.poster;
    if (item.captions) {
      const captions = document.createElement('track');
      captions.kind = 'captions';
      captions.src = item.captions;
      captions.label = 'Captions';
      video.appendChild(captions);
    }
    try {
      await video.play();
    } catch {
      if (token !== generation) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.hidden = true;
      poster.hidden = false;
      playButton.hidden = false;
      status.hidden = false;
    }
  });

  video.addEventListener('error', () => {
    if (!video.hasAttribute('src')) return;
    video.pause();
    video.hidden = true;
    poster.hidden = false;
    playButton.hidden = false;
    status.hidden = false;
  });

  const updateArrows = () => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = max < 5 || track.scrollLeft < 5;
    next.disabled = max < 5 || track.scrollLeft > max - 5;
  };
  const scroll = direction => {
    const card = cards[0];
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    track.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  };
  cards.forEach(card => card.addEventListener('click', () => choose(card)));
  prev.addEventListener('click', () => scroll(-1));
  next.addEventListener('click', () => scroll(1));
  track.addEventListener('scroll', updateArrows, {passive:true});
  window.addEventListener('resize', updateArrows, {passive:true});

  choose(cards.find(card => card.getAttribute('aria-pressed') === 'true') || cards[0]);
  requestAnimationFrame(updateArrows);
})();