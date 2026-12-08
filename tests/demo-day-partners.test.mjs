import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

globalThis.crypto ??= webcrypto;
const source = await readFile(new URL('../functions/api/demo-day-partners.js', import.meta.url), 'utf8');
const { onRequest } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const valid = {
  name: 'Sample Partner', email: 'PARTNER@example.test', company: 'Example Learning', role: 'Product lead',
  website: 'https://example.test/tool', lti: 'unknown', interest: 'showcase', description: '3D learning across science subjects.',
  heard_from: 'wistudi-publishing', consent: true
};
const url = 'https://global.wistudi.com/api/demo-day-partners';
function call(data = valid, options = {}) {
  return onRequest({ request: new Request(url, {
    method: options.method || 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://global.wistudi.com', ...options.headers },
    ...(options.method === 'GET' ? {} : { body: options.raw ?? JSON.stringify(data) })
  }), env: options.env ?? { RESEND_API_KEY: 'mock-key' } });
}

test('partner registrations deliver every field to the event team and preserve the event identity', async () => {
  const original = globalThis.fetch;
  const deliveries = [];
  globalThis.fetch = async (target, init) => {
    deliveries.push({ target, init, body: JSON.parse(init.body) });
    return Response.json({ id: 'mock-receipt' });
  };
  try {
    const response = await call();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.equal(deliveries.length, 1);
    const delivery = deliveries[0];
    assert.equal(delivery.target, 'https://api.resend.com/emails');
    assert.deepEqual(delivery.body.to, ['partner@wistudi.com']);
    assert.equal(delivery.body.reply_to, 'partner@example.test');
    assert.equal(delivery.body.subject, 'Wistudi Demo Day 2026 — new partner interest');
    for (const text of ['Example Learning', 'Product lead', 'https://example.test/tool', 'Not sure yet', 'Showcase my product', 'How they heard about Wistudi: Wistudi Publishing', valid.description, 'Contact permission: Agreed', '/demo-day-2026/partners/', 'Showcase participation has not yet been confirmed']) {
      assert.ok(delivery.body.text.includes(text), `Missing registration detail: ${text}`);
    }
    assert.match(delivery.init.headers['Idempotency-Key'], /^demo-day-2026-[a-f0-9]{64}$/);
    await call();
    assert.equal(deliveries[1].init.headers['Idempotency-Key'], delivery.init.headers['Idempotency-Key']);
    await call({ ...valid, description: 'An updated product description.' });
    assert.notEqual(deliveries[2].init.headers['Idempotency-Key'], delivery.init.headers['Idempotency-Key']);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  } finally { globalThis.fetch = original; }
});

test('invalid registrations are rejected before any external request', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Validation must not send a request'); };
  try {
    for (const name of ['name', 'email', 'company', 'role', 'website', 'description', 'heard_from']) {
      assert.equal((await call({ ...valid, [name]: '' })).status, 400, name);
    }
    for (const change of [
      { email: 'broken-address' }, { email: 'a@example.test\r\nBcc: other@example.test' },
      { consent: false }, { consent: 'true' }, { website: 'javascript:alert(1)' },
      { interest: '__proto__' }, { lti: '__proto__' }, { company: 'x'.repeat(181) },
      { description: 'x'.repeat(3001) }, { heard_from: '__proto__' },
      { heard_from: 'other', heard_from_other: '' }, { heard_from_other: 'x'.repeat(161) }
    ]) assert.equal((await call({ ...valid, ...change })).status, 400, JSON.stringify(change).slice(0, 80));
    assert.equal((await call([], {})).status, 400);
    assert.equal((await call(null, {})).status, 400);
    assert.equal((await call({}, { raw: '{invalid json' })).status, 400);
    assert.equal((await call({}, { raw: 'x'.repeat(17000) })).status, 413);
    assert.equal((await call(valid, { headers: { Origin: 'https://unrelated.example' } })).status, 403);
    assert.equal((await call(valid, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
    assert.equal((await call(valid, { method: 'GET' })).status, 405);
    assert.equal((await call({ ...valid, partner_extra_field: 'spam' })).status, 200);
  } finally { globalThis.fetch = original; }
});

test('provider failures and absent configuration never report a successful registration', async () => {
  const original = globalThis.fetch;
  try {
    assert.equal((await call(valid, { env: {} })).status, 503);
    globalThis.fetch = async () => new Response('Unavailable', { status: 500 });
    assert.equal((await call()).status, 502);
    globalThis.fetch = async () => { throw new Error('network'); };
    assert.equal((await call()).status, 502);
    globalThis.fetch = async () => Response.json({});
    assert.equal((await call()).status, 502);
  } finally { globalThis.fetch = original; }
});

test('the page links working assets, covers multiple subjects, and has consistent required controls', async () => {
  const html = await readFile(new URL('../demo-day-2026/partners/index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.ok(!/One English lesson/i.test(html));
  for (const text of ['The publishing layer', 'The teaching layer', 'Environmental science', 'Human biology', 'Language learning', 'Courses &amp; curricula', 'Digital flipbooks', 'Worksheets &amp; downloads', 'Interactive videos', 'video conferencing built into Wistudi']) assert.ok(html.includes(text), text);
  for (const name of ['name', 'email', 'company', 'role', 'website', 'description', 'heard_from', 'consent']) assert.match(html, new RegExp(`<[^>]+name="${name}"[^>]+required`));
  assert.match(html, /name="heard_from_other"[^>]+disabled/);
  assert.match(html, /id="heard-from-other-field" hidden/);
  assert.match(html, /action="\/api\/demo-day-partners"/);
  assert.match(html, /https:\/\/global\.wistudi\.com\/demo-day-2026\/partners\//);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, 'HTML IDs must be unique');
  for (const match of html.matchAll(/(?:src|href)="(\/(?:assets\/)[^"]+)"/g)) {
    await readFile(new URL(`..${match[1]}`, import.meta.url));
  }
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(match[1]), `Missing anchor ${match[1]}`);
});
