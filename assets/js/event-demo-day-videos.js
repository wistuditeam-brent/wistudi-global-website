const COPY = {
  en: { soon: 'Video coming soon.', play: 'Play video', previous: 'Previous video', next: 'Next video', error: 'This video could not be played. Please try again or choose another video.', showing: (n, total, title) => `Video ${n} of ${total}: ${title}` },
  vi: { soon: 'Video sắp ra mắt.', play: 'Phát video', previous: 'Video trước', next: 'Video tiếp theo', error: 'Chưa thể phát video này. Vui lòng thử lại hoặc chọn video khác.', showing: (n, total, title) => `Video ${n} trên ${total}: ${title}` }
};

function localAsset(value, base, prefix, extensions) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, base);
    if (url.origin !== new URL(base).origin || !['http:', 'https:'].includes(url.protocol) ||
        !url.pathname.startsWith(prefix) || !extensions.test(url.pathname)) return '';
    return url.href;
  } catch { return ''; }
}

function localized(value, locale) {
  return typeof value?.[locale] === 'string' ? value[locale].trim() : typeof value?.en === 'string' ? value.en.trim() : '';
}

export function normalizePlaylist(config, base, locale = 'en') {
  if (!Array.isArray(config?.videos) || !config.videos.length || config.videos.length > 8) return [];
  const ids = new Set();
  return config.videos.flatMap(item => {
    if (!item || typeof item.id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(item.id) || ids.has(item.id)) return [];
    const title = localized(item.title, locale);
    const poster = localAsset(localized(item.poster, locale), base, '/assets/images/demo-day-2026/', /\.(svg|png|webp|jpe?g)$/i);
    if (!title || !poster) return [];
    ids.add(item.id);
    return [{
      id: item.id, title, poster,
      src: localAsset(item.src, base, '/assets/videos/demo-day-2026/', /\.(mp4|webm)$/i),
      captions: (Array.isArray(item.captions) ? item.captions : []).flatMap(track => {
        const src = localAsset(track?.src, base, '/assets/videos/demo-day-2026/', /\.vtt$/i);
        return src && /^(en|vi)(-[A-Za-z0-9]+)*$/.test(track.srclang || '')
          ? [{ src, srclang: track.srclang, label: typeof track.label === 'string' ? track.label : track.srclang }]
          : [];
      })
    }];
  });
}

// One media element is reused. Selecting a slide stops and unloads the old clip;
// a source is attached only after the visitor explicitly presses Play.
export function createPlayback(video, configureTracks = () => {}) {
  let source = '';
  return {
    select(nextSource) {
      source = nextSource || '';
      video.pause();
      video.removeAttribute('src');
      video.replaceChildren();
      video.load();
    },
    async play() {
      if (!source) return false;
      const expected = source;
      if (video.getAttribute('src') !== source || video.error) {
        video.setAttribute('src', source);
        configureTracks();
      }
      await video.play();
      return source === expected;
    }
  };
}

export async function initializeVideoSlider(root) {
  const locale = root.ownerDocument.documentElement.lang === 'vi' ? 'vi' : 'en';
  const copy = COPY[locale];
  const doc = root.ownerDocument;
  const video = root.querySelector('video');
  const poster = root.querySelector('[data-video-poster]');
  const play = root.querySelector('[data-video-play]');
  const title = root.querySelector('[data-video-title]');
  const count = root.querySelector('[data-video-count]');
  const status = root.querySelector('[data-video-status]');
  const announcement = root.querySelector('[data-video-announcement]');
  const thumbnails = root.querySelector('[data-video-thumbnails]');
  const previous = root.querySelector('[data-video-previous]');
  const next = root.querySelector('[data-video-next]');
  let items = [...thumbnails.querySelectorAll('[data-video-select]')].map(button => ({
    id: button.dataset.videoId, title: button.querySelector('span').textContent,
    poster: button.querySelector('img').src,
    src: localAsset(button.dataset.videoSrc, doc.baseURI, '/assets/videos/demo-day-2026/', /\.(mp4|webm)$/i), captions: []
  }));
  let index = -1;
  let version = 0;
  let pointer = null;
  let ignoreClickUntil = 0;
  const playback = createPlayback(video, () => {
    let selectedDefault = false;
    for (const caption of items[index].captions) {
      const track = doc.createElement('track');
      track.kind = 'captions'; track.src = caption.src; track.srclang = caption.srclang; track.label = caption.label;
      if (!selectedDefault && caption.srclang.split('-')[0] === locale) { track.default = true; selectedDefault = true; }
      video.append(track);
    }
  });

  function selectSlide(target, force = false) {
    if (!items.length) return;
    const selected = (target + items.length) % items.length;
    if (selected === index && !force) return;
    version++;
    index = selected;
    const item = items[index];
    playback.select(item.src);
    video.hidden = true;
    poster.hidden = false; poster.src = item.poster; poster.alt = item.title;
    video.poster = item.poster;
    video.setAttribute('aria-label', item.title);
    title.textContent = item.title;
    count.textContent = `${index + 1} / ${items.length}`;
    play.hidden = false; play.disabled = !item.src;
    play.setAttribute('aria-label', `${copy.play}: ${item.title}`);
    status.textContent = item.src ? '' : copy.soon;
    announcement.textContent = copy.showing(index + 1, items.length, item.title);
    previous.disabled = next.disabled = items.length < 2;
    [...thumbnails.querySelectorAll('[data-video-select]')].forEach((button, n) => {
      button.disabled = false;
      button.setAttribute('aria-pressed', String(n === index));
    });
  }

  root.addEventListener('click', event => {
    if (Date.now() < ignoreClickUntil && event.target.closest('[data-video-frame], [data-video-thumbnails]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  previous.addEventListener('click', () => selectSlide(index - 1));
  next.addEventListener('click', () => selectSlide(index + 1));
  thumbnails.addEventListener('click', event => {
    const button = event.target.closest('[data-video-select]');
    if (button) selectSlide(Number(button.dataset.videoSelect));
  });
  root.addEventListener('keydown', event => {
    if (!event.target.closest('[data-video-select], [data-video-previous], [data-video-next]')) return;
    let target;
    if (event.key === 'ArrowLeft') target = index - 1;
    else if (event.key === 'ArrowRight') target = index + 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = items.length - 1;
    else return;
    event.preventDefault();
    selectSlide(target);
    thumbnails.querySelector(`[data-video-select="${index}"]`)?.focus();
  });
  // Leave native video seeking and controls alone; swipe the poster or selectors.
  root.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || event.target === video || !event.target.closest('[data-video-frame], [data-video-thumbnails]')) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  root.addEventListener('pointerup', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      ignoreClickUntil = Date.now() + 400;
      selectSlide(index + (dx < 0 ? 1 : -1));
    }
  });
  root.addEventListener('pointercancel', () => { pointer = null; });

  play.addEventListener('click', async () => {
    if (!items[index]?.src) return;
    const token = version;
    poster.hidden = true; play.hidden = true; video.hidden = false;
    status.textContent = '';
    try {
      await playback.play();
    } catch {
      if (token !== version) return;
      video.pause(); video.hidden = true; poster.hidden = false; play.hidden = false;
      status.textContent = copy.error;
    }
  });
  video.addEventListener('error', () => {
    if (!video.getAttribute('src')) return;
    video.pause(); video.hidden = true; poster.hidden = false; play.hidden = false;
    status.textContent = copy.error;
  });
  previous.setAttribute('aria-label', copy.previous);
  next.setAttribute('aria-label', copy.next);
  selectSlide(0);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(root.dataset.videoConfig, { cache: 'no-cache', signal: controller.signal });
    if (!response.ok) return;
    const configured = normalizePlaylist(await response.json(), doc.baseURI, locale);
    if (!configured.length) return;
    if (JSON.stringify(configured) === JSON.stringify(items)) return;
    const activeId = items[index]?.id;
    items = configured;
    const buttons = items.map((item, n) => {
      const button = doc.createElement('button');
      button.type = 'button'; button.className = 'video-thumbnail';
      button.dataset.videoSelect = String(n); button.dataset.videoId = item.id;
      button.setAttribute('aria-pressed', 'false');
      const image = doc.createElement('img');
      image.src = item.poster; image.alt = ''; image.width = 320; image.height = 180;
      image.loading = 'lazy'; image.decoding = 'async';
      const label = doc.createElement('span'); label.textContent = item.title;
      button.append(image, label);
      return button;
    });
    thumbnails.replaceChildren(...buttons);
    const restored = items.findIndex(item => item.id === activeId);
    selectSlide(restored < 0 ? 0 : restored, true);
  } catch {
    // Missing configuration leaves the static, accessible two-poster fallback intact.
  } finally { clearTimeout(timeout); }
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-video-slider]').forEach(initializeVideoSlider);
