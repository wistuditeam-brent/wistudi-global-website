import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(await readFile(path.join(root, 'assets/videos/demo-day-2026/videos.json'), 'utf8'));
const issues = [];
const requireMedia = process.argv.includes('--require-media');
let ready = 0;
const ids = new Set();
async function asset(value, prefix, extension) {
  if (typeof value !== 'string' || !value.startsWith(prefix) || !extension.test(value) || value.includes('..')) {
    issues.push(`Invalid local asset path: ${value}`); return;
  }
  try {
    const file = await stat(path.join(root, value));
    if (!file.isFile() || !file.size) issues.push(`Empty or invalid asset: ${value}`);
    if (file.size >= 25 * 1024 * 1024) issues.push(`Asset must be smaller than 25 MiB: ${value}`);
  } catch { issues.push(`Missing asset: ${value}`); }
}
if (!Array.isArray(config.videos) || config.videos.length !== 3) issues.push('Exactly three introduction video slots are expected.');
for (const item of config.videos || []) {
  if (!/^[a-z0-9-]{1,60}$/.test(item.id) || ids.has(item.id)) issues.push(`Invalid or repeated video ID: ${item.id}`);
  ids.add(item.id);
  for (const locale of ['en', 'vi']) {
    if (!item.title?.[locale]?.trim()) issues.push(`Missing ${locale} title: ${item.id}`);
    await asset(item.poster?.[locale], '/assets/images/demo-day-2026/', /\.(svg|png|webp|jpe?g)$/i);
  }
  if (item.src === null) {
    if (requireMedia) issues.push(`Video not uploaded yet: ${item.id}`);
  } else {
    await asset(item.src, '/assets/videos/demo-day-2026/', /\.(mp4|webm)$/i);
    ready++;
  }
  if (!Array.isArray(item.captions)) issues.push(`Captions must be an array: ${item.id}`);
  for (const track of item.captions || []) {
    if (!/^(en|vi)(-[A-Za-z0-9]+)*$/.test(track.srclang || '') || !track.label?.trim()) issues.push(`Invalid caption language/label: ${item.id}`);
    await asset(track.src, '/assets/videos/demo-day-2026/', /\.vtt$/i);
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log(`Demo Day video configuration valid. Media configured: ${ready}/3${ready < 3 ? ' (draft; videos pending)' : ''}.`);
