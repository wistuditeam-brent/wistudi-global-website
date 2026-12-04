import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('Distributor Watch First is the default first view in both locale pages', async () => {
  for (const [path,lang] of [['../distributor-room/index.html','en'],['../distributor-room/vi/index.html','vi']]) {
    const html = await read(path);
    assert.match(html, new RegExp('<html lang="'+lang+'">'));
    assert.match(html, /class="screen page distributor-watch-page active" id="watchScreen"/);
    assert.match(html, /<section class="screen page" id="home">/);
    assert.match(html, /import \{ renderWatchFirst \} from '\/client-room\/watch-first\.js\?v=20261204-flows-centered'/);
    assert.match(html, /renderWatchFirst\(document\.getElementById\('distributorWatchContent'\),vi\)/);
    assert.match(html, /\/client-room\/watch-first\.css\?v=20261204-flows-centered/);
    assert.match(html, /\/distributor-room\/watch-first\.css\?v=20261204-shared/);
    assert.match(html, /screens=\[watchScreen,home,videoList,toc,viewer,videoScreen\]/);
    assert.match(html, /if\(a==='watch-first'\)screen\(watchScreen\)/);
    assert.match(html, /else if\(view==='contents'\|\|view==='presentations'\)screen\(home\);else screen\(watchScreen\)/);
    assert.match(html, /#distributorWatchContent \.watch-player'\)\?\.pause\(\)/);
    assert.match(html, /view==='platform-video'/);
    assert.match(html, /view==='event-video'/);
    assert.match(html, /viewer\.requestFullscreen/);
  }
});

test('Distributor header has a translated Watch First option and retains tab during language changes', async () => {
  const header = await read('../distributor-room/shared/global-header.js');
  assert.match(header, /watchFirst:'Watch First'/);
  assert.match(header, /watchFirst:'Xem để bắt đầu'/);
  assert.match(header, /data-room-action="watch-first"/);
  assert.match(header, /href="'\+navHref\(locale,'watch-first'\)/);
  assert.match(header, /params\.get\('view'\)\|\|'watch-first'/);
  assert.match(header, /this\.href=targetLanguageHref\(locale,section\)/);
  assert.match(header, /history\.replaceState\(null,'',a\.href\)/);
  assert.match(header, /section==='gallery'/);
  assert.match(header, /section==='releases'/);
  assert.match(header, /data-room-action="contents"/);
  assert.match(header, /data-room-action="videos"/);
});

test('Client and Distributor Rooms share the same 3 functioning media files and bilingual descriptions', async () => {
  const script = await read('../client-room/watch-first.js');
  const files = [
    '../assets/videos/demo-day-2026/xp-videos-v2.mp4',
    '../assets/videos/demo-day-2026/Flipbooks.mp4',
    '../assets/videos/demo-day-2026/interactive-flows-v1.mp4',
    '../assets/images/demo-day-2026/videos/xp-videos-v2.webp',
    '../assets/images/demo-day-2026/videos/flipbooks-v1.webp',
    '../assets/images/demo-day-2026/videos/interactive-flows-v1.webp'
  ];
  for (const file of files) {
    assert.ok((await stat(new URL(file, import.meta.url))).size > 0, file);
    assert.ok(script.includes(file.slice(2)), file);
  }
  assert.match(script, /title: \{ en: 'Interactive Flows', vi: 'Flow tương tác' \}/);
  assert.match(script, /const lang = vietnamese \? 'vi' : 'en'/);
  assert.match(script, /left: buttons\[selected\]\.offsetLeft/);
});

test('Featured play button remains centered on desktop and small screens', async () => {
  const shared = await read('../client-room/watch-first.css');
  const distributor = await read('../distributor-room/watch-first.css');
  assert.match(shared, /\.watch-play\{position:absolute;top:50%;left:50%;transform:translate\(-50%,-50%\)/);
  assert.match(shared, /font-size:1\.2rem;left:50%/);
  assert.match(distributor, /\.distributor-watch-page \.watch-feature\{/);
  assert.match(distributor, /\.distributor-watch-page \.watch-frame\{/);
});

test('All Distributor Room sections load the updated translated header, not a stale cached script', async () => {
  const pages = [
    '../distributor-room/index.html',
    '../distributor-room/vi/index.html',
    '../distributor-room/gallery/index.html',
    '../distributor-room/vi/gallery/index.html',
    '../distributor-room/feature-releases/index.html',
    '../distributor-room/vi/feature-releases/index.html'
  ];
  for (const path of pages) {
    const html = await read(path);
    assert.match(html, /\/distributor-room\/shared\/global-header\.js\?v=20261204-watch-first/);
    assert.match(html, /\/distributor-room\/shared\/global-header\.css\?v=20261204-watch-first/);
  }
  const script = await read('../distributor-room/shared/global-header.js');
  assert.match(script, /aria-label="'\+L\.watchFirst\+'/);
});
