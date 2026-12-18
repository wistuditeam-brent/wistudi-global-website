import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { preferredDemoDayLocale, isDemoDayAttendeePath, demoDayAttendeeResponse } from '../functions/_demo-day-locale.mjs';

function request({ query = '', country, cookie, language, path = '/demo-day-2026/', method = 'GET' } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('cookie', cookie);
  if (language) headers.set('accept-language', language);
  const req = new Request('https://global.wistudi.com' + path + query, { method, headers });
  if (country !== undefined) Object.defineProperty(req, 'cf', { value: { country } });
  return req;
}

test('Vietnam is automatic; explicit language and saved choices take precedence', () => {
  for (const country of ['VN', 'vn']) assert.equal(preferredDemoDayLocale(request({ country, language: 'en-US' })), 'vi');
  assert.equal(preferredDemoDayLocale(request({ country: 'US', language: 'vi-VN' })), 'en');
  assert.equal(preferredDemoDayLocale(request({ country: 'VN', query: '?lang=en' })), 'en');
  assert.equal(preferredDemoDayLocale(request({ country: 'US', query: '?lang=vi' })), 'vi');
  assert.equal(preferredDemoDayLocale(request({ country: 'VN', cookie: 'wistudi_demo_day_locale=en' })), 'en');
  assert.equal(preferredDemoDayLocale(request({ country: 'US', cookie: 'wistudi_demo_day_locale=vi' })), 'vi');
  assert.equal(preferredDemoDayLocale(request({ country: 'US', query: '?lang=en', cookie: 'wistudi_demo_day_locale=vi' })), 'en');
  assert.equal(preferredDemoDayLocale(request({ country: 'VN', cookie: 'wistudi_locale=en; wistudi_demo_day_locale=invalid' })), 'vi');
  assert.equal(preferredDemoDayLocale(request({ country: 'XX', language: 'vi-VN,vi;q=0.9,en;q=0.8' })), 'vi');
  assert.equal(preferredDemoDayLocale(request({ language: 'en;q=0,vi' })), 'vi');
  assert.equal(preferredDemoDayLocale(request()), 'en');
});

test('the exception covers only attendee entry points, without changing partner or public pages', () => {
  for (const path of ['/demo-day-2026', '/demo-day-2026/', '/demo-day-2026/index.html', '/demo-day-2026/vi/', '/demo-day-2026/vi/index.html']) assert.ok(isDemoDayAttendeePath(path), path);
  for (const path of ['/', '/client-room/', '/demo-day-2026/partners/', '/demo-day-2026/partners/index.html', '/api/demo-day-attendees', '/demo-day-2026/other/', '/resources/']) assert.equal(isDemoDayAttendeePath(path), false, path);
});

test('translated HTML is served on first paint, retains the renderer, and cannot bleed through a shared cache', async () => {
  let assets = [], renders = 0, nextCalls = 0;
  const context = {
    request: request({ country: 'VN' }),
    env: { ASSETS: { fetch: async url => { assets.push(url.href); return new Response('<html lang="vi">Đăng ký tham dự</html>', { headers: { 'content-type': 'text/html' } }); } } },
    next: async () => { nextCalls++; return new Response('<html lang="en">Register to attend</html>', { headers: { 'content-type': 'text/html' } }); }
  };
  const render = async ctx => { renders++; return ctx.next(); };
  let response = await demoDayAttendeeResponse(context, render);
  assert.match(await response.text(), /lang="vi"/);
  assert.deepEqual(assets, ['https://global.wistudi.com/demo-day-2026/vi/']);
  assert.equal(renders, 1);
  assert.equal(nextCalls, 0);
  assert.equal(response.headers.get('content-language'), 'vi');
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  assert.equal(response.headers.get('cdn-cache-control'), 'no-store');
  assert.match(response.headers.get('vary'), /Cookie/);
  assert.equal(response.headers.get('set-cookie'), null, 'automatic location defaults are not saved as manual choices');
  response = await demoDayAttendeeResponse({ ...context, request: request({ country: 'VN', query: '?lang=en&utm_source=event' }) }, render);
  assert.match(await response.text(), /lang="en"/);
  assert.equal(nextCalls, 1);
  assert.match(response.headers.get('set-cookie'), /wistudi_demo_day_locale=en; Path=\/demo-day-2026\/; Max-Age=31536000; SameSite=Lax; Secure/);
  assert.equal(response.headers.get('content-language'), 'en');
  const head = await demoDayAttendeeResponse({ ...context, request: request({ country: 'VN', method: 'HEAD' }) }, render);
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('content-language'), 'vi');
});

test('aliases retain campaign parameters and cannot create language redirect loops', async () => {
  const response = await demoDayAttendeeResponse({ request: request({ path: '/demo-day-2026/vi/', query: '?utm_source=school' }) }, () => { throw new Error('Alias should redirect'); });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://global.wistudi.com/demo-day-2026/?utm_source=school&lang=vi');
});

test('manual links preserve campaign parameters and the current section, using an event-only cookie', async () => {
  const links = ['en', 'vi'].map(locale => ({
    dataset: { demoLanguage: locale }, attrs: {},
    setAttribute(key, value) { this.attrs[key] = value; }, removeAttribute(key) { delete this.attrs[key]; },
    addEventListener(name, callback) { this[name] = callback; }
  }));
  const document = { documentElement: { lang: 'vi' }, cookie: '', querySelectorAll: () => links };
  const script = await readFile(new URL('../assets/js/event-demo-day-locale.js', import.meta.url), 'utf8');
  vm.runInNewContext(script, { document, URL, location: { href: 'https://global.wistudi.com/demo-day-2026/?utm_source=school#register' } });
  assert.equal(links[0].href, 'https://global.wistudi.com/demo-day-2026/?utm_source=school&lang=en#register');
  assert.equal(links[1].attrs['aria-current'], 'page');
  links[0].click();
  assert.match(document.cookie, /^wistudi_demo_day_locale=en;path=\/demo-day-2026\//);
  assert.doesNotMatch(document.cookie, /wistudi_locale=/);
});

test('the Vietnamese page fully translates copy and preserves archive links, artwork and event language', async () => {
  const en = await readFile(new URL('../demo-day-2026/index.html', import.meta.url), 'utf8');
  const vi = await readFile(new URL('../demo-day-2026/vi/index.html', import.meta.url), 'utf8');
  assert.match(vi, /<html lang="vi">/);
  for (const phrase of ['Đăng ký trở thành đối tác', 'Những nội dung nổi bật', 'Khoa học môi trường', 'Cơ thể người', 'Trực tuyến · Tiếng Anh', 'Sự kiện đã kết thúc.', 'Xem lại buổi demo', 'Mở bản ghi trên Zoom']) assert.ok(vi.includes(phrase), phrase);
  assert.doesNotMatch(vi, /<form\b|Đăng ký tham dự|\/api\/demo-day-attendees/);
  assert.ok(vi.includes('href="/demo-day-2026/apply/?source=participants">Đăng ký trở thành đối tác'));
  assert.ok(vi.includes('src="https://us06web.zoom.us/rec/share/zeylE5MwGGOHG2hgVrldOWbh2PvLNZTseS5VtVTffnGP90SEajL-7V2BOTuy0fsb.sDmaVaw-OFqg4_p9"'));
  assert.ok(vi.includes('href="https://us06web.zoom.us/rec/share/zeylE5MwGGOHG2hgVrldOWbh2PvLNZTseS5VtVTffnGP90SEajL-7V2BOTuy0fsb.sDmaVaw-OFqg4_p9" target="_blank"'));
  const text = html => [...html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').matchAll(/>([^<]+)</g)].map(m => m[1].trim()).filter(Boolean);
  const vietnamese = new Set(text(vi));
  const allowed = new Set(['English', 'Tiếng Việt', 'Email', '(GMT+7)', '14:00–16:00 (GMT+7)', 'Wistudi Demo Day', 'Wistudi Demo Day 2026', 'Wistudi Publishing', 'EduNexus', 'Edtech Agency', 'partner@wistudi.com']);
  for (const value of text(en)) {
    if (/[A-Za-z]{3}/.test(value) && !allowed.has(value)) assert.equal(vietnamese.has(value), false, `Untranslated copy: ${value}`);
  }
  const values = html => [...html.matchAll(/(?:name|value)="([^"]+)"/g)].map(m => m[0]);
  assert.deepEqual(values(vi), values(en), 'metadata fields must remain consistent across languages');
  for (const match of vi.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)) await readFile(new URL('..' + match[1], import.meta.url));
  assert.equal((vi.match(/class="wordmark"/g) || []).length, 1);
  assert.equal((vi.match(/<li><span>0[1-7]<\/span>/g) || []).length, 7);
  const event = JSON.parse(vi.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(event.inLanguage, 'en', 'the event remains presented in English');
  assert.equal(event.startDate, '2026-12-17T14:00:00+07:00');
});
