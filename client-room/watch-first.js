// Curated quick-start videos. Reuse the published Demo Day media rather than copying MP4s.
// The three clips are reused from the shared Demo Day assets; the Flows source and poster were imported from the release branch.
const WATCH_VIDEOS = [
  {
    id: 'xp-video',
    src: '/assets/videos/demo-day-2026/xp-videos-v2.mp4',
    poster: '/assets/images/demo-day-2026/videos/xp-videos-v2.webp',
    title: { en: 'XP Videos', vi: 'Video tương tác XP Video' },
    description: {
      en: 'See how Wistudi brings interactive activities into video-based learning.',
      vi: 'Khám phá cách Wistudi kết hợp hoạt động tương tác vào trải nghiệm học qua video.'
    }
  },
  {
    id: 'flipbooks',
    src: '/assets/videos/demo-day-2026/Flipbooks.mp4',
    poster: '/assets/images/demo-day-2026/videos/flipbooks-v1.webp',
    title: { en: 'Flipbooks', vi: 'Sách lật tương tác' },
    description: {
      en: 'Explore interactive flipbooks as a way to create and share learning content.',
      vi: 'Khám phá cách tạo và chia sẻ nội dung học tập với sách lật tương tác.'
    }
  },
  {
    id: 'interactive-flows',
    src: '/assets/videos/demo-day-2026/interactive-flows-v1.mp4',
    poster: '/assets/images/demo-day-2026/videos/interactive-flows-v1.webp',
    title: { en: 'Interactive Flows', vi: 'Flow tương tác' },
    description: {
      en: 'Explore how Flows combine interactive content into complete learning experiences.',
      vi: 'Khám phá cách Flow kết hợp nội dung tương tác thành trải nghiệm học tập hoàn chỉnh.'
    }
  }
];

function element(tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value !== undefined) el.textContent = value;
  return el;
}

export function renderWatchFirst(container, vietnamese, downloadControl = null) {
  const lang = vietnamese ? 'vi' : 'en';
  const copy = vietnamese ? {
    kicker: 'BẮT ĐẦU', heading: 'Xem để bắt đầu', intro: 'Bắt đầu tại đây với các video ngắn giúp bạn nhanh chóng khám phá Wistudi.',
    selected: 'Video đang chọn', play: 'Phát video', previous: 'Video trước', next: 'Video tiếp theo',
    playlist: 'Chọn video', failed: 'Không thể phát video. Vui lòng thử lại hoặc chọn video khác.'
  } : {
    kicker: 'QUICK START', heading: 'Watch First', intro: 'Start here with short videos to quickly explore what you can create with Wistudi.',
    selected: 'Selected video', play: 'Play video', previous: 'Previous video', next: 'Next video',
    playlist: 'Choose a video', failed: 'The video could not be played. Try again or choose another video.'
  };
  const root = element('section', 'watch-first');
  root.setAttribute('aria-label', copy.heading);
  const feature = element('div', 'watch-feature');
  const intro = element('div', 'watch-intro');
  intro.append(element('div', 'kicker', copy.kicker), element('h2', 'big-title', copy.heading), element('p', 'copy', copy.intro));
  const main = element('div', 'watch-main');
  const frame = element('div', 'watch-frame');
  const player = element('video', 'watch-player');
  player.controls = true;
  player.playsInline = true;
  player.preload = 'none';
  player.hidden = true;
  const preview = element('div', 'watch-preview');
  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  image.fetchPriority = 'high';
  const still = element('video', 'watch-still');
  still.muted = true;
  still.playsInline = true;
  still.preload = 'metadata';
  still.tabIndex = -1;
  still.setAttribute('aria-hidden', 'true');
  still.hidden = true;
  const tint = element('div', 'watch-tint');
  const overlay = element('div', 'watch-overlay');
  const selectedLabel = element('span', 'watch-selected-label', copy.selected);
  const selectedTitle = element('h3', 'watch-selected-title');
  const selectedDescription = element('p', 'watch-selected-description');
  overlay.append(selectedLabel, selectedTitle, selectedDescription);
  const play = element('button', 'watch-play', '▶');
  play.type = 'button';
  play.setAttribute('aria-label', copy.play);
  const error = element('p', 'watch-error', copy.failed);
  error.hidden = true;
  preview.append(image, still, tint, overlay, play, error);
  let featuredDownload = null;
  frame.append(player, preview);
  main.append(frame);
  feature.append(intro, main);
  const strip = element('div', 'watch-strip');
  const prev = element('button', 'watch-arrow', '‹');
  prev.type = 'button';
  prev.setAttribute('aria-label', copy.previous);
  const next = element('button', 'watch-arrow', '›');
  next.type = 'button';
  next.setAttribute('aria-label', copy.next);
  const track = element('div', 'watch-track');
  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', copy.playlist);
  const buttons = [];
  function addCard(item, index) {
    const card = element('button', 'watch-card');
    card.type = 'button';
    card.setAttribute('aria-label', item.title[lang]);
    const thumbnail = element('div', 'watch-card-thumb');
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = '';
    if (item.poster) {
      img.src = item.poster;
      thumbnail.append(img);
    } else {
      const frame = element('video');
      frame.src = item.src + '#t=0.1';
      frame.preload = 'metadata';
      frame.muted = true;
      frame.playsInline = true;
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      thumbnail.append(frame);
    }
    const miniPlay = element('span', 'watch-mini-play', '▶');
    miniPlay.setAttribute('aria-hidden', 'true');
    thumbnail.append(miniPlay);
    card.append(thumbnail, element('span', 'watch-card-title', item.title[lang]));
    card.addEventListener('click', () => select(index));
    if (downloadControl) {
      const tile = element('div', 'watch-download-item');
      tile.append(card, downloadControl({ title: item.title[lang], url: item.src, vi: vietnamese, kind: 'video' }));
      track.append(tile);
    } else track.append(card);
    buttons.push(card);
  }
  WATCH_VIDEOS.forEach(addCard);
  strip.append(prev, track, next);
  root.append(feature, strip);
  container.append(root);
  let selected = 0;
  function select(index) {
    selected = (index + WATCH_VIDEOS.length) % WATCH_VIDEOS.length;
    const item = WATCH_VIDEOS[selected];
    player.pause();
    player.removeAttribute('src');
    player.load();
    player.hidden = true;
    preview.hidden = false;
    error.hidden = true;
    if (item.poster) {
      still.pause();
      still.removeAttribute('src');
      still.load();
      still.hidden = true;
      image.src = item.poster;
      image.hidden = false;
    } else {
      image.hidden = true;
      image.removeAttribute('src');
      still.src = item.src + '#t=0.1';
      still.hidden = false;
    }
    selectedTitle.textContent = item.title[lang];
    selectedDescription.textContent = item.description[lang];
    if (downloadControl) {
      featuredDownload?.remove();
      featuredDownload = downloadControl({ title: item.title[lang], url: item.src, vi: vietnamese, kind: 'video' });
      preview.append(featuredDownload);
    }
    player.poster = item.poster || '';
    player.setAttribute('aria-label', item.title[lang]);
    play.setAttribute('aria-label', copy.play + ': ' + item.title[lang]);
    buttons.forEach((card, i) => {
      card.classList.toggle('selected', i === selected);
      card.setAttribute('aria-pressed', String(i === selected));
    });
    if (downloadControl) {
      const tile = buttons[selected].parentElement;
      track.scrollTo({ left: tile.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft, behavior: 'smooth' });
    } else track.scrollTo({ left: buttons[selected].offsetLeft - track.offsetLeft, behavior: 'smooth' });
  }
  function start() {
    const item = WATCH_VIDEOS[selected];
    error.hidden = true;
    player.src = item.src;
    player.hidden = false;
    preview.hidden = true;
    player.play().catch(() => {
      player.controls = true;
      // Native controls remain available if browser autoplay policies intervene.
    });
  }
  play.addEventListener('click', start);
  player.addEventListener('error', () => {
    player.hidden = true;
    preview.hidden = false;
    error.hidden = false;
  });
  prev.addEventListener('click', () => select(selected - 1));
  next.addEventListener('click', () => select(selected + 1));
  select(0);
}