import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { Script } from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const exists = async path => assert.ok((await stat(new URL('../' + path.replace(/^\//,''),import.meta.url))).size>0, path);
const getScript = html => html.match(/<script id="home-redesign-js">([\s\S]*?)<\/script>/)?.[1];

test('homepage product cards replace gallery and retain hero', async () => {
  const html = await read('index.html');
  const hero = html.indexOf('<section class="home-hero hero"');
  const cards = html.indexOf('id="video-tutorials"');
  const partner = html.indexOf('<section class="partner-ecosystem"');
  assert.ok(hero >= 0 && hero < cards && cards < partner);
  assert.equal((html.match(/id="video-tutorials"/g) || []).length, 1);
  const section = html.slice(cards,partner);
  assert.equal((section.match(/class="home-video-trigger"/g)||[]).length,3);
  assert.equal((section.match(/class="home-demo-link"/g)||[]).length,3);
  assert.doesNotMatch(section, /<video\b|ws-tour-main-play/);
  assert.equal((section.match(/class="home-product-icon" src="data:image\/webp;base64,/g)||[]).length,3);
});

test('three original tutorial videos and posters exist, modal plays on demand and releases source', async () => {
  const html = await read('index.html');
  const js = getScript(html);
  new Script(js);
  const manifest = JSON.parse(await read('assets/videos/demo-day-2026/videos.json'));
  assert.deepEqual(manifest.videos.map(x => x.id), ['flipbooks','xp-videos','interactive-flows']);
  for(const item of manifest.videos) {
    assert.ok(html.includes('data-src="'+item.src+'"'),item.src);
    assert.ok(html.includes('data-poster="'+item.poster.en+'"'),item.poster.en);
    await exists(item.src);
    await exists(item.poster.en);
  }
  assert.match(html, /<dialog class="home-video-dialog"/);
  assert.match(html, /<video controls playsinline preload="none"><\/video>/);
  assert.match(js, /dialog\.showModal\(\);sync\(\);player\.play\(\)/);
  assert.match(js, /player\.pause\(\);player\.removeAttribute\('src'\);player\.load\(\)/);
});

test('six original showcase animations autoplay muted and loop without visible overlay controls', async () => {
  const html = await read('index.html');
  const js = getScript(html);
  const videos = [...html.matchAll(/<video class="autoplay-showcase(?: hero-showcase-video)?" autoplay muted loop playsinline[^>]*src="([^"]+)"[^>]*>/g)].map(m=>m[1]);
  assert.equal(videos.length,6);
  assert.equal(new Set(videos).size,6);
  for(const video of videos) await exists(video);
  assert.doesNotMatch(html,/class="home-inline-play"/);
  assert.match(js,/IntersectionObserver/);
  assert.match(js,/v\.muted = true/);
  assert.match(js,/v\.play\(\)/);
  assert.match(js,/v\.pause\(\)/);
  assert.match(js,/prefers-reduced-motion/);
  assert.match(js,/hero-media-frame\.is-playing/);
});

test('original hero overview runtime remains discoverable and opens the original video',async()=>{
  const html=await read('index.html');
  const core=await read('assets/js/site-shell-core.js');
  const hero=await read('assets/js/hero-video.js');
  assert.match(html,/<section class="home-hero hero"[\s\S]*?<div class="hero-visual home-hero-visual"[\s\S]*?<div class="home-media hero-media-frame"><video class="autoplay-showcase hero-showcase-video"/);
  assert.match(core,/\.hero \.hero-visual \.hero-media-frame \.hero-showcase-video/);
  assert.match(core,/\/assets\/js\/hero-video\.js/);
  assert.match(hero,/HERO%20VIDEO\.mp4/);
  await exists('assets/media/HERO VIDEO.mp4');
  assert.match(hero,/button\.addEventListener\('click',startOverview\)/);
  assert.match(hero,/setFloating/);
});

test('homepage Sign Up directs to registration; staging protections not promoted',async()=>{
  const html=await read('index.html');
  const header=html.match(/<header class="ws-site-header" id="ws-home-header">[\s\S]*?<\/header>/)[0];
  assert.equal((header.match(/href="https:\/\/wistudi\.com\/sign-up">Sign Up<\/a>/g)||[]).length,2);
  assert.match(html,/#ws-home-header \.ws-contact-message\{display:none!important\}/);
  // Preview branch intentionally uses noindex; production must use canonical URL.
  assert.match(html,/<link rel="canonical" href="https:\/\/global\.wistudi\.com\/">|<meta name="robots" content="noindex,nofollow">/);
});

test('new interface labels are translated for the six supported additional locales', async () => {
  const labels = ['Coming soon', 'Play tutorial video', "We couldn't play this video. Please try again.",
    'See Wistudi in action', 'Create an XP Video', 'Build a Flow', 'Make a Flipbook'];
  for (const locale of ['vi', 'zh-cn', 'th', 'id', 'ms', 'ar']) {
    const data = JSON.parse(await read('assets/i18n/' + locale + '.json'));
    for (const label of labels) assert.ok(data.strings[label], locale + ': ' + label);
  }
});
