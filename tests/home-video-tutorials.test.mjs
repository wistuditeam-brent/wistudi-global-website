import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('homepage gallery follows hero and precedes capabilities without replacing existing hero', async () => {
  const html = await read('index.html');
  const hero = html.indexOf('<section class="hero">');
  const gallery = html.indexOf('id="video-tutorials"');
  const capabilities = html.indexOf('id="platform"');
  assert.ok(hero >= 0 && hero < gallery && gallery < capabilities);
  const section = html.slice(gallery, capabilities);
  assert.equal((html.match(/id="video-tutorials"/g) || []).length, 1);
  assert.equal((section.match(/<video\b/g) || []).length, 1);
  assert.match(section, /preload="none"/);
  assert.doesNotMatch(section, /<video[^>]*autoplay/);
  assert.match(html, /assets\/css\/home-video-tutorials\.css/);
  assert.match(html, /assets\/js\/home-video-tutorials\.js/);
  assert.match(section, /class="ws-tour-main-play"/);
});

test('gallery plays all three Demo Day videos, with actual posters', async () => {
  const html = await read('index.html');
  const js = await read('assets/js/home-video-tutorials.js');
  const manifest = JSON.parse(await read('assets/videos/demo-day-2026/videos.json'));
  assert.deepEqual(manifest.videos.map(x => x.id), ['flipbooks', 'xp-videos', 'interactive-flows']);
  for (const item of manifest.videos) {
    assert.ok(js.includes(item.src), item.src);
    assert.ok(js.includes(item.poster.en), item.poster.en);
    assert.ok(html.includes(item.poster.en), item.poster.en);
  }
  assert.match(js, /await video\.play\(\)/);
  assert.match(js, /video\.pause\(\)/);
  assert.match(js, /video\.removeAttribute\('src'\)/);
  assert.match(js, /if \(!item\?\.src\) return/);
  assert.doesNotMatch(js, /video\.autoplay\s*=\s*true/);
});

test('Flow is selectable and intro/header stay in normal document flow', async () => {
  const html = await read('index.html');
  const js = await read('assets/js/home-video-tutorials.js');
  const cards = [...html.matchAll(/data-tour-id="(xp-video|flipbook|flow)" aria-pressed="(true|false)"( disabled)?/g)]
    .map(m => [m[1], m[2], Boolean(m[3])]);
  assert.deepEqual(cards, [
    ['xp-video', 'true', false],
    ['flipbook', 'false', false],
    ['flow', 'false', false]
  ]);
  assert.doesNotMatch(html, /ws-tour-feature-note|ws-tour-kicker|ws-tour-card-soon/);
  assert.match(html, /interactive-flows-v1\.webp/);
  assert.match(js, /interactive-flows-v1\.mp4/);
  const css = await read('assets/css/home-video-tutorials.css');
  assert.match(css, /\.ws-video-tour \.ws-tour-intro \{/);
  assert.match(css, /position: static !important/);
  assert.match(css, /#0e0b1b/);
});

test('new interface labels are translated for the six supported additional locales', async () => {
  const labels = ['Coming soon', 'Play tutorial video', "We couldn't play this video. Please try again.",
    'See Wistudi in action', 'Create an XP Video', 'Build a Flow', 'Make a Flipbook'];
  for (const locale of ['vi', 'zh-cn', 'th', 'id', 'ms', 'ar']) {
    const data = JSON.parse(await read('assets/i18n/' + locale + '.json'));
    for (const label of labels) assert.ok(data.strings[label], locale + ': ' + label);
  }
});
