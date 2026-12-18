import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

globalThis.crypto ??= webcrypto;
import { onRequest } from '../functions/api/demo-day-attendees.js';
function mockDb(writes = []) { return { prepare(sql) { return { bind(...params) { return { async run() { writes.push({ sql, params }); return { success: true }; } }; } }; } }; }
const valid = {
  name: 'Test Attendee', email: 'ATTENDEE@example.test', phone: '+84 000 000 000',
  organisation: 'Example College', role: 'Learning design lead', organisation_type: 'higher-education',
  sessions: ['language', 'biology'], interests: ['team-management', 'publishing', 'content-conversion'],
  follow_up: true, consent: true
};
function call(data = valid, options = {}) {
  return onRequest({ request: new Request('https://global.wistudi.com/api/demo-day-attendees', {
    method: options.method || 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://global.wistudi.com', ...options.headers },
    ...(options.method === 'GET' ? {} : { body: options.raw ?? JSON.stringify(data) })
  }), env: options.env ?? { RESEND_API_KEY: 'mock-key', DEMO_DAY_REGISTRATIONS_DB: mockDb() } });
}

test('registration preserves all attendance and organisation preferences in the event-team record', async () => {
  const original = globalThis.fetch;
  const deliveries = [];
  globalThis.fetch = async (url, init) => {
    deliveries.push({ url, init, body: JSON.parse(init.body) });
    return Response.json({ id: 'mock-receipt' });
  };
  try {
    const response = await call();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, confirmation_email_accepted: true, notification_email_accepted: true });
    assert.equal(deliveries.length, 2);
    const { url, body, init } = deliveries[1];
    assert.equal(url, 'https://api.resend.com/emails');
    assert.deepEqual(body.to, ['partner@wistudi.com']);
    assert.equal(body.reply_to, 'attendee@example.test');
    assert.equal(body.subject, 'Wistudi Demo Day 2026 — new attendee registration');
    for (const text of ['Test Attendee', '+84 000 000 000', 'Example College', 'Learning design lead',
      'University / college', 'Language learning with interactive AI; Human biology',
      'Team management; Content creation & publishing; AI-assisted content conversion',
      'Organisation follow-up requested: Yes', 'Contact permission: Agreed',
      '17 December 2026, 14:00–16:00', 'Send the joining link to the attendee by email closer to 17 December.',
      'https://global.wistudi.com/demo-day-2026/']) assert.ok(body.text.includes(text), text);
    assert.match(init.headers['Idempotency-Key'], /^demo-day-2026-demo-day-attendee-notification-[a-f0-9]{64}$/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    // Reordered checkbox selections are the same registration, so retries cannot duplicate delivery.
    await call({ ...valid, sessions: [...valid.sessions].reverse(), interests: [...valid.interests].reverse() });
    assert.equal(deliveries[3].init.headers['Idempotency-Key'], init.headers['Idempotency-Key']);
    await call({ ...valid, follow_up: false });
    assert.notEqual(deliveries[5].init.headers['Idempotency-Key'], init.headers['Idempotency-Key']);
  } finally { globalThis.fetch = original; }
});

test('people can register to attend without an optional phone, interest or sales enquiry', async () => {
  const original = globalThis.fetch;
  let saved;
  globalThis.fetch = async (_, init) => { saved = JSON.parse(init.body); return Response.json({ id: 'receipt' }); };
  try {
    const { phone, interests, follow_up, ...attendanceOnly } = valid;
    assert.equal((await call({ ...attendanceOnly, sessions: ['full-event', 'biology'] })).status, 200);
    assert.match(saved.text, /Phone \/ Zalo: Not provided/);
    assert.match(saved.text, /Sessions: Full event\n/);
    assert.match(saved.text, /Areas of interest: None selected/);
    assert.match(saved.text, /Organisation follow-up requested: No/);
    await call(valid, { env: { RESEND_API_KEY: 'mock', DEMO_DAY_REGISTRATIONS_DB: mockDb(), DEMO_DAY_ATTENDEES_TO_EMAIL: 'events@example.test' } });
    assert.deepEqual(saved.to, ['events@example.test']);
  } finally { globalThis.fetch = original; }
});

test('invalid identities and checkbox choices are rejected before any delivery', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Validation must not deliver'); };
  try {
    for (const key of ['name', 'email', 'organisation', 'role', 'organisation_type']) {
      assert.equal((await call({ ...valid, [key]: '' })).status, 400, key);
    }
    for (const change of [
      { email: 'broken' }, { email: 'a@example.test\r\nBcc: other@example.test' },
      { name: 'x'.repeat(121) }, { organisation: 'x'.repeat(181) }, { role: 'x'.repeat(121) },
      { phone: 'x'.repeat(81) }, { phone: {} }, { organisation_type: '__proto__' },
      { sessions: [] }, { sessions: 'language' }, { sessions: ['__proto__'] }, { sessions: undefined },
      { interests: ['unknown'] }, { interests: 'publishing' }, { interests: [null] },
      { follow_up: 'true' }, { consent: false }, { consent: 'true' }
    ]) assert.equal((await call({ ...valid, ...change })).status, 400, JSON.stringify(change));
    assert.equal((await call(null)).status, 400);
    assert.equal((await call([])).status, 400);
    assert.equal((await call({}, { raw: '{broken' })).status, 400);
    assert.equal((await call({}, { raw: 'x'.repeat(17000) })).status, 413);
    assert.equal((await call(valid, { headers: { Origin: 'https://unrelated.example' } })).status, 403);
    assert.equal((await call(valid, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
    const get = await call(valid, { method: 'GET' });
    assert.equal(get.status, 405);
    assert.equal(get.headers.get('allow'), 'POST');
    assert.equal((await call({ ...valid, attendee_extra_field: 'spam' })).status, 200);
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
    assert.equal(writes[0].params[3], 'attendee');
    const saved = JSON.parse(writes[0].params[7]);
    assert.equal(saved.email, valid.email.toLowerCase());
    assert.equal(saved.name, valid.name);
    assert.equal(saved.consent, true);
    globalThis.fetch = async () => { throw new Error('network'); };
    assert.equal((await call(valid, { env })).status, 200);
    assert.equal(writes.length, 2);
    assert.equal((await call(valid, { env: { DEMO_DAY_REGISTRATIONS_DB: mockDb() } })).status, 200);
    globalThis.fetch = async () => { assert.fail('Must not send if storage failed'); };
    const unavailable = { prepare() { return { bind() { return { async run() { throw new Error('database unavailable'); } }; } }; } };
    assert.equal((await call(valid, { env: { RESEND_API_KEY: 'mock', DEMO_DAY_REGISTRATIONS_DB: unavailable } })).status, 503);
  } finally { globalThis.fetch = original; }
});

test('Vietnamese registrations receive localized errors and record the correspondence preference', async () => {
  const original = globalThis.fetch;
  let record;
  globalThis.fetch = async (_, init) => { record = JSON.parse(init.body); return Response.json({ id: 'receipt' }); };
  try {
    const invalid = await call({ ...valid, locale: 'vi', email: 'invalid' });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /Vui lòng nhập email hợp lệ/);
    assert.equal((await call({ ...valid, locale: 'vi' })).status, 200);
    assert.match(record.text, /Preferred correspondence language: Tiếng Việt/);
    const unavailable = await call({ ...valid, locale: 'vi' }, { env: {} });
    assert.match((await unavailable.json()).error, /Không thể lưu đăng ký/);
    assert.equal((await call({ ...valid, locale: 'unknown' })).status, 400);
  } finally { globalThis.fetch = original; }
});

test('the archived participants page preserves content and directs visitors to the recording and partnership application', async () => {
  const html = await readFile(new URL('../demo-day-2026/index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.ok(!/sample lesson|One English lesson|Showcase my product/i.test(html));
  for (const text of ['What to explore', 'AI-assisted', 'modular builder', 'team management', 'Human biology',
    'Environmental science', 'Flipbooks &amp; storybooks', 'video conferencing built into Wistudi',
    '/demo-day-2026/partners/']) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /<form\b|\/api\/demo-day-attendees|event-demo-day-attendees\.js/);
  assert.match(html, /This event has ended\./);
  assert.ok(html.includes('href="/demo-day-2026/apply/?source=participants&amp;lang=en">Apply to Become a Partner'));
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
  const event = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(event.startDate, '2026-12-17T14:00:00+07:00');
  assert.equal(event.endDate, '2026-12-17T16:00:00+07:00');
  assert.equal(event.isAccessibleForFree, true);
  assert.equal(event.url, 'https://global.wistudi.com/demo-day-2026/');
});
