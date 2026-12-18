import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

globalThis.crypto ??= webcrypto;
import { onRequest } from '../functions/api/demo-day-partners.js';
function mockDb(writes = []) { return { prepare(sql) { return { bind(...params) { return { async run() { writes.push({ sql, params }); return { success: true }; } }; } }; } }; }
const valid = {
  name: 'Sample Partner', email: 'PARTNER@example.test', company: 'Example Learning', role: 'Product lead',
  website: 'https://example.test/tool', lti: 'unknown', interest: 'showcase', description: '3D learning across science subjects.',
  consent: true
};
const url = 'https://global.wistudi.com/api/demo-day-partners';
function call(data = valid, options = {}) {
  return onRequest({ request: new Request(url, {
    method: options.method || 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://global.wistudi.com', ...options.headers },
    ...(options.method === 'GET' ? {} : { body: options.raw ?? JSON.stringify(data) })
  }), env: options.env ?? { RESEND_API_KEY: 'mock-key', DEMO_DAY_REGISTRATIONS_DB: mockDb() } });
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
    assert.deepEqual(await response.json(), { ok: true, confirmation_email_accepted: true, notification_email_accepted: true });
    assert.equal(deliveries.length, 2);
    const delivery = deliveries[1];
    assert.equal(delivery.target, 'https://api.resend.com/emails');
    assert.deepEqual(delivery.body.to, ['partner@wistudi.com']);
    assert.equal(delivery.body.reply_to, 'partner@example.test');
    assert.equal(delivery.body.subject, 'Wistudi Demo Day 2026 — new partner interest');
    for (const text of ['Example Learning', 'Product lead', 'https://example.test/tool', 'Not sure yet', 'Showcase my product', valid.description, 'Contact permission: Agreed', '/demo-day-2026/partners/', 'Showcase participation has not yet been confirmed']) {
      assert.ok(delivery.body.text.includes(text), `Missing registration detail: ${text}`);
    }
    assert.doesNotMatch(delivery.body.text, /How they heard about Wistudi/);
    assert.match(delivery.init.headers['Idempotency-Key'], /^demo-day-2026-demo-day-partner-notification-[a-f0-9]{64}$/);
    await call();
    assert.equal(deliveries[3].init.headers['Idempotency-Key'], delivery.init.headers['Idempotency-Key']);
    await call({ ...valid, description: 'An updated product description.' });
    assert.notEqual(deliveries[5].init.headers['Idempotency-Key'], delivery.init.headers['Idempotency-Key']);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  } finally { globalThis.fetch = original; }
});

test('invalid registrations are rejected before any external request', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Validation must not send a request'); };
  try {
    for (const name of ['name', 'email', 'company', 'role', 'website', 'description']) {
      assert.equal((await call({ ...valid, [name]: '' })).status, 400, name);
    }
    for (const change of [
      { email: 'broken-address' }, { email: 'a@example.test\r\nBcc: other@example.test' },
      { consent: false }, { consent: 'true' }, { website: 'javascript:alert(1)' },
      { interest: '__proto__' }, { lti: '__proto__' }, { company: 'x'.repeat(181) },
      { description: 'x'.repeat(3001) }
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

test('registration is stored before delivery, even when the provider fails', async () => {
  const original = globalThis.fetch;
  const writes = [];
  const env = { RESEND_API_KEY: 'mock', DEMO_DAY_REGISTRATIONS_DB: mockDb(writes) };
  try {
    assert.equal((await call(valid, { env: {} })).status, 503);
    let deliveries = 0;
    globalThis.fetch = async () => { assert.ok(writes.length > 0); deliveries++; return new Response('Unavailable', { status: 500 }); };
    let response = await call(valid, { env });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, confirmation_email_accepted: false, notification_email_accepted: false });
    assert.equal(writes.length, 1);
    assert.equal(deliveries, 2);
    assert.equal(writes[0].params[3], 'partner');
    const saved = JSON.parse(writes[0].params[7]);
    assert.equal(saved.email, valid.email.toLowerCase());
    assert.equal(saved.name, valid.name);
    assert.equal(saved.consent, true);
    assert.equal(Object.hasOwn(saved, 'heard_from'), false);
    assert.equal(Object.hasOwn(saved, 'heard_from_other'), false);
    globalThis.fetch = async () => { throw new Error('network'); };
    assert.equal((await call(valid, { env })).status, 200);
    assert.equal(writes.length, 2);
    assert.equal((await call(valid, { env: { DEMO_DAY_REGISTRATIONS_DB: mockDb() } })).status, 200);
    globalThis.fetch = async () => { assert.fail('Must not send if storage failed'); };
    const unavailable = { prepare() { return { bind() { return { async run() { throw new Error('database unavailable'); } }; } }; } };
    assert.equal((await call(valid, { env: { RESEND_API_KEY: 'mock', DEMO_DAY_REGISTRATIONS_DB: unavailable } })).status, 503);
  } finally { globalThis.fetch = original; }
});

test('the archived partners page preserves content and directs visitors to the recording and partnership application', async () => {
  const html = await readFile(new URL('../demo-day-2026/partners/index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.ok(!/One English lesson/i.test(html));
  for (const text of ['The publishing layer', 'The teaching layer', 'Environmental science', 'Human biology', 'Language learning', 'Courses &amp; curricula', 'Digital flipbooks', 'Worksheets &amp; downloads', 'Interactive videos', 'video conferencing built into Wistudi']) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /<form\b|\/api\/demo-day-partners|event-demo-day-partners\.js/);
  assert.match(html, /This event has ended\./);
  assert.ok(html.includes('href="/demo-day-2026/apply/?source=partners&amp;lang=en">Apply to Become a Partner'));
  assert.match(html, /https:\/\/global\.wistudi\.com\/demo-day-2026\/partners\//);
  assert.match(html, /href="#recording"/);
  assert.match(html, /id="recording"/);
  const recording = 'https://us06web.zoom.us/rec/share/zeylE5MwGGOHG2hgVrldOWbh2PvLNZTseS5VtVTffnGP90SEajL-7V2BOTuy0fsb.sDmaVaw-OFqg4_p9';
  assert.ok(html.includes('src="' + recording + '"'));
  assert.ok(html.includes('href="' + recording + '" target="_blank" rel="noopener noreferrer"'));
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, 'HTML IDs must be unique');
  for (const match of html.matchAll(/(?:src|href)="(\/(?:assets\/)[^"]+)"/g)) {
    await readFile(new URL(`..${match[1]}`, import.meta.url));
  }
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(match[1]), `Missing anchor ${match[1]}`);
});
