import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const source = url => readFile(new URL(url, import.meta.url), 'utf8');

test('Watch First is the first, default Client Room section without modifying the existing video category', async () => {
  const cms = await source('../client-room/cms.js');
  assert.match(cms, /const baseCategories=\[\['watch-first',W\.watchFirst,0\],\['presentation'/);
  assert.match(cms, /active='watch-first'/);
  assert.match(cms, /renderWatchFirst\(\$\('content'\),vi,downloadControl\)/);
  assert.match(cms, /if\(failed&&active!=='watch-first'\)/);
  assert.match(cms, /if\(active==='video'\)renderVideos\(shown\)/);
});

test('Both English and Vietnamese Client Room pages load the responsive feature', async () => {
  for (const page of ['../client-room/index.html', '../client-room/vi/index.html']) {
    const html = await source(page);
    assert.match(html, /\/client-room\/watch-first\.css\?v=20261204-flows-centered/);
    assert.match(html, /\/client-room\/cms\.js\?v=20261204-flows-centered/);
  }
});

test('Featured player reuses published demo videos and genuine thumbnail frames', async () => {
  const js = await source('../client-room/watch-first.js');
  const media = [
    '../assets/videos/demo-day-2026/Flipbooks.mp4',
    '../assets/videos/demo-day-2026/xp-videos-v2.mp4',
    '../assets/videos/demo-day-2026/interactive-flows-v1.mp4',
    '../assets/images/demo-day-2026/videos/flipbooks-v1.webp',
    '../assets/images/demo-day-2026/videos/xp-videos-v2.webp',
    '../assets/images/demo-day-2026/videos/interactive-flows-v1.webp'
  ];
  for (const path of media) {
    assert.ok((await stat(new URL(path, import.meta.url))).size > 0, path);
    assert.ok(js.includes(path.slice(2)), path);
  }
  assert.ok(!js.includes("'XP Videos.mp4'"), 'The retired XP clip should not be published again');
  assert.match(js, /player\.pause\(\)/);
  assert.match(js, /player\.play\(\)/);
  assert.match(js, /aria-pressed/);
});

test('Existing presentation deep links still select the presentation view', async () => {
  const cms = await source('../client-room/cms.js');
  assert.match(cms, /active=new URLSearchParams\(location\.search\)\.has\('presentation'\)\?'presentation':'watch-first'/);
  assert.match(cms, /if\(requested&&active==='presentation'\)/);
});


test('Interactive Flows is a third published tutorial, using its actual Demo Day video and poster', async () => {
  const js = await source('../client-room/watch-first.js');
  assert.match(js, /id: 'interactive-flows'/);
  assert.match(js, /src: '\/assets\/videos\/demo-day-2026\/interactive-flows-v1\.mp4'/);
  assert.match(js, /poster: '\/assets\/images\/demo-day-2026\/videos\/interactive-flows-v1\.webp'/);
  assert.doesNotMatch(js, /OPTIONAL_FLOWS|\/Flows\.mp4|method: 'HEAD'/);
  const clip = await stat(new URL('../assets/videos/demo-day-2026/interactive-flows-v1.mp4', import.meta.url));
  assert.ok(clip.size > 1_000_000 && clip.size < 26_214_400, 'Flows clip must be real and fit Cloudflare Pages file limits');
});

test('Main video play button is centered at every breakpoint', async () => {
  const css = await source('../client-room/watch-first.css');
  assert.match(css, /\.watch-play\{[^}]*top:50%;left:50%;transform:translate\(-50%,-50%\)/);
  assert.match(css, /@media\(max-width:560px\)\{[\s\S]*?\.watch-play\{[^}]*left:50%/);
  assert.doesNotMatch(css, /left:68%|left:80%/);
});
