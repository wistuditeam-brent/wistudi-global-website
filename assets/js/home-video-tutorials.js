/* Homepage tutorial gallery. Add actual MP4/WEBM files and optional posters here only after approval.
   No media is requested or autoplayed until an available tutorial is selected. */
(() => {
  'use strict';
  const root = document.getElementById('video-tutorials');
  if (!root) return;

  const videos = {
    'xp-video': { src: '', poster: '', captions: '' },
    'flow': { src: '', poster: '', captions: '' },
    'flipbook': { src: '', poster: '', captions: '' }
  };
  const stage = root.querySelector('.ws-tour-stage');
  const placeholder = root.querySelector('.ws-tour-stage-placeholder');
  const video = root.querySelector('.ws-tour-video');
  const selectedLabel = root.querySelector('[data-tour-current]');
  const title = root.querySelector('[data-tour-feature-title]');
  const description = root.querySelector('[data-tour-feature-description]');
  const cards = [...root.querySelectorAll('.ws-tour-card')];
  const track = root.querySelector('.ws-tour-track');
  const prev = root.querySelector('[data-tour-prev]');
  const next = root.querySelector('[data-tour-next]');

  const choose = (card) => {
    const id = card.dataset.tourId;
    if (!Object.prototype.hasOwnProperty.call(videos, id)) return;
    const item = videos[id];
    cards.forEach(button => button.setAttribute('aria-pressed', String(button === card)));
    const newTitle = card.querySelector('.ws-tour-card-title')?.textContent?.trim() || '';
    const newDescription = card.querySelector('.ws-tour-card-description')?.textContent?.trim() || '';
    title.textContent = newTitle;
    description.textContent = newDescription;
    if (selectedLabel) selectedLabel.textContent = newTitle;

    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.querySelectorAll('track').forEach(node => node.remove());
    video.load();
    if (item.src) {
      video.src = item.src;
      if (item.poster) video.poster = item.poster;
      if (item.captions) {
        const captions = document.createElement('track');
        captions.kind = 'captions';
        captions.src = item.captions;
        captions.label = 'Captions';
        video.appendChild(captions);
      }
      video.hidden = false;
      placeholder.hidden = true;
      stage.classList.add('ws-tour-has-video');
      // Native controls; intentionally no autoplay.
      video.load();
    } else {
      video.hidden = true;
      placeholder.hidden = false;
      stage.classList.remove('ws-tour-has-video');
    }
  };

  const updateArrows = () => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = max < 5 || track.scrollLeft < 5;
    next.disabled = max < 5 || track.scrollLeft > max - 5;
  };
  const scroll = direction => {
    const card = cards[0];
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    track.scrollBy({left: direction * (card.getBoundingClientRect().width + gap), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };
  cards.forEach(card => card.addEventListener('click', () => choose(card)));
  prev.addEventListener('click', () => scroll(-1));
  next.addEventListener('click', () => scroll(1));
  track.addEventListener('scroll', updateArrows, {passive:true});
  window.addEventListener('resize', updateArrows, {passive:true});

  choose(cards.find(card => card.getAttribute('aria-pressed') === 'true') || cards[0]);
  requestAnimationFrame(updateArrows);
})();
