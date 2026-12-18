import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const script = await readFile(new URL('../assets/js/event-demo-day-videos.js', import.meta.url), 'utf8');
const { normalizePlaylist, createPlayback } = await import('data:text/javascript;base64,' + Buffer.from(script).toString('base64'));
const base = 'https://global.wistudi.com/demo-day-2026/';
const config = { videos: [
  { id: 'introduction', title: { en: 'Meet Wistudi', vi: 'Giới thiệu Wistudi' }, src: null,
    poster: { en: '/assets/images/demo-day-2026/videos/introduction-en.svg', vi: '/assets/images/demo-day-2026/videos/introduction-vi.svg' }, captions: [] },
  { id: 'experience', title: { en: 'Explore Wistudi', vi: 'Khám phá Wistudi' }, src: null,
    poster: { en: '/assets/images/demo-day-2026/videos/experience-en.svg', vi: '/assets/images/demo-day-2026/videos/experience-vi.svg' }, captions: [] }
] };
const fixture = () => structuredClone(config);

test('pending media keeps two usable, localized poster slides without broken video sources', () => {
  const en = normalizePlaylist(config, base, 'en');
  const vi = normalizePlaylist(config, base, 'vi');
  assert.equal(en.length, 2);
  assert.equal(vi.length, 2);
  assert.deepEqual(en.map(item => item.src), ['', '']);
  assert.equal(en[0].title, 'Meet Wistudi');
  assert.equal(vi[0].title, 'Giới thiệu Wistudi');
  assert.match(vi[0].poster, /introduction-vi\.svg$/);
});

test('media and captions are limited to the local event assets', () => {
  const data = fixture();
  data.videos[0].src = '/assets/videos/demo-day-2026/introduction.mp4';
  data.videos[0].captions = [
    { src: '/assets/videos/demo-day-2026/introduction-vi.vtt', srclang: 'vi', label: 'Tiếng Việt' },
    { src: 'https://other.example/track.vtt', srclang: 'en' },
    { src: '/assets/videos/demo-day-2026/track.vtt', srclang: 'invalid' }
  ];
  const item = normalizePlaylist(data, base, 'vi')[0];
  assert.equal(item.src, 'https://global.wistudi.com/assets/videos/demo-day-2026/introduction.mp4');
  assert.equal(item.captions.length, 1);
  assert.equal(item.captions[0].label, 'Tiếng Việt');
  for (const src of ['javascript:alert(1)', 'https://other.example/video.mp4', '/assets/videos/demo-day-2026/../outside.mp4', '/assets/videos/demo-day-2026/video.html']) {
    data.videos[0].src = src;
    assert.equal(normalizePlaylist(data, base)[0].src, '', src);
  }
  data.videos[0].poster.en = 'https://other.example/poster.png';
  assert.equal(normalizePlaylist(data, base).length, 1, 'invalid posters cannot replace static fallback with a broken slide');
  assert.deepEqual(normalizePlaylist(null, base), []);
  data.videos[0] = structuredClone(data.videos[1]);
  assert.equal(normalizePlaylist(data, base).length, 1, 'duplicate IDs are excluded');
});

function fakeVideo() {
  return {
    attrs: new Map(), children: ['old caption'], pauses: 0, loads: 0, plays: 0,
    pause() { this.pauses++; }, load() { this.loads++; },
    getAttribute(name) { return this.attrs.get(name) ?? null; },
    setAttribute(name, value) { this.attrs.set(name, value); },
    removeAttribute(name) { this.attrs.delete(name); },
    replaceChildren(...children) { this.children = children; },
    async play() { this.plays++; }
  };
}

test('only explicit Play attaches media; selecting another slide pauses and unloads the old clip and captions', async () => {
  const video = fakeVideo();
  const playback = createPlayback(video, () => video.children.push('new caption'));
  playback.select('first.mp4');
  assert.equal(video.getAttribute('src'), null);
  assert.equal(video.plays, 0);
  assert.equal(await playback.play(), true);
  assert.equal(video.getAttribute('src'), 'first.mp4');
  assert.deepEqual(video.children, ['new caption']);
  playback.select('second.mp4');
  assert.equal(video.getAttribute('src'), null);
  assert.equal(video.pauses, 2);
  assert.equal(video.loads, 2);
  assert.deepEqual(video.children, []);
  assert.equal(video.plays, 1, 'selection never starts the next video');
  await playback.play();
  assert.equal(video.getAttribute('src'), 'second.mp4');
  playback.select('');
  assert.equal(await playback.play(), false);
  assert.equal(video.plays, 2, 'pending media is not requested');
});

test('late playback completion cannot be mistaken for the newly selected slide', async () => {
  const video = fakeVideo();
  let finish;
  video.play = () => new Promise(resolve => { finish = resolve; });
  const playback = createPlayback(video);
  playback.select('first.mp4');
  const pending = playback.play();
  playback.select('second.mp4');
  finish();
  assert.equal(await pending, false);
  assert.equal(video.getAttribute('src'), null);
});

test('playback failures are exposed to the localized retry UI', async () => {
  const video = fakeVideo();
  video.play = async () => { throw new Error('unsupported media'); };
  const playback = createPlayback(video);
  playback.select('broken.mp4');
  await assert.rejects(playback.play(), /unsupported media/);
});

test('all three pages place the shared product player after the demo recording and retain existing content and branding', async () => {
  for (const file of ['demo-day-2026/index.html', 'demo-day-2026/vi/index.html', 'demo-day-2026/partners/index.html']) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const section = html.match(/<section[^>]+data-video-slider[\s\S]*?<\/section>/)?.[0];
    assert.ok(section, file);
    const before = html.slice(0, html.indexOf(section)).trimEnd();
    assert.ok(before.endsWith('</section>') && before.includes('id="recording"'), 'product player follows the recording section');
    assert.equal((html.match(/<video\b/g) || []).length, 1);
    assert.match(section, /<video controls playsinline preload="none"[^>]+hidden>/);
    assert.doesNotMatch(section, /\bautoplay\b|<video[^>]+\bsrc=/);
    assert.equal((section.match(/data-video-select="[012]"/g) || []).length, 3);
    assert.match(html, /type="module" src="\/assets\/js\/event-demo-day-videos\.js/);
    assert.match(html, /href="\/assets\/css\/demo-day-2026-videos\.css/);
    assert.equal((html.match(/class="wordmark"/g) || []).length, 1);
    assert.equal((html.match(/<li><span>0[1-7]<\/span>/g) || []).length, 7);
    if (file.includes('/vi/')) {
      for (const phrase of ['Khám phá Wistudi qua video.', 'Sách lật tương tác', 'Video tương tác XP Video', 'Video tiếp theo', 'Phát video', 'Chọn video']) assert.ok(section.includes(phrase), phrase);
      assert.doesNotMatch(section, /Meet Wistudi|Explore Wistudi|Play video|Next video|coming soon/);
    }
  }
});

test('the released playlist and static page fallbacks preserve Flipbooks, XP Videos, then Interactive Flows', async () => {
  const manifest = JSON.parse(await readFile(new URL('../assets/videos/demo-day-2026/videos.json', import.meta.url), 'utf8'));
  assert.deepEqual(manifest.videos.map(item => item.id), ['flipbooks', 'xp-videos', 'interactive-flows']);
  assert.deepEqual(manifest.videos.map(item => item.src), ['/assets/videos/demo-day-2026/Flipbooks.mp4', '/assets/videos/demo-day-2026/xp-videos-v2.mp4', '/assets/videos/demo-day-2026/interactive-flows-v1.mp4']);
  for (const [file, locale] of [['demo-day-2026/index.html', 'en'], ['demo-day-2026/vi/index.html', 'vi'], ['demo-day-2026/partners/index.html', 'en']]) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const section = html.match(/<section[^>]+data-video-slider[\s\S]*?<\/section>/)[0];
    const ids = [...section.matchAll(/data-video-id="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(ids, ['flipbooks', 'xp-videos', 'interactive-flows']);
    const sources = [...section.matchAll(/data-video-src="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(sources, manifest.videos.map(item => item.src));
    for (const item of manifest.videos) {
      assert.ok(section.includes(item.title[locale]), file + ': ' + item.id);
      assert.ok(section.includes(item.poster[locale]), file + ': ' + item.poster[locale]);
    }
    assert.match(section, new RegExp('data-video-title>' + manifest.videos[0].title[locale] + '<'));
    assert.doesNotMatch(section, />Video (coming soon|sắp ra mắt)\./);
  }
});
