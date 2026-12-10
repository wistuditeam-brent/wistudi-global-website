import { storeDemoDayRegistration } from '../_lib/demo-day-registration-store.js';
import { sendDemoDayEmail } from '../_lib/demo-day-email.js';
const EVENT = 'Wistudi Demo Day 2026';
const PAGE = 'https://global.wistudi.com/demo-day-2026/partners/';
const MAX_BODY = 16384;
const INTERESTS = Object.freeze({
  showcase: 'Showcase my product',
  integration: 'Explore an integration partnership',
  distribution: 'Explore Wistudi’s distributor network',
  attend: 'Attend as an EdTech partner'
});
const LTI = Object.freeze({
  unknown: 'Not sure yet',
  supported: 'Already supported',
  'in-development': 'In development',
  'not-supported': 'Not currently supported'
});
const HEARD_FROM = Object.freeze({
  'wistudi-publishing': 'Wistudi Publishing',
  'edunexus': 'EduNexus',
  'edtech-agency': 'Edtech Agency',
  other: 'Other'
});

const respond = (status, payload) => new Response(JSON.stringify(payload), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? { Allow: 'POST' } : {})
  }
});

function field(data, name, max) {
  if (typeof data[name] !== 'string') return '';
  const value = data[name].trim();
  return value.length <= max ? value : '';
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return respond(405, { error: 'Please use the partner registration form.' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return respond(403, { error: 'Please submit the form from the Wistudi event page.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return respond(415, { error: 'Please submit the form as JSON.' });
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) return respond(413, { error: 'Your submission is too long.' });

  let data;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY) return respond(413, { error: 'Your submission is too long.' });
    data = JSON.parse(body);
  } catch {
    return respond(400, { error: 'Please check your form details and try again.' });
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return respond(400, { error: 'Please check your form details.' });
  if (data.partner_extra_field) return respond(200, { ok: true });

  const registration = {
    name: field(data, 'name', 120).replace(/[\r\n]+/g, ' '),
    email: field(data, 'email', 200).toLowerCase(),
    company: field(data, 'company', 180).replace(/[\r\n]+/g, ' '),
    role: field(data, 'role', 120).replace(/[\r\n]+/g, ' '),
    website: field(data, 'website', 500),
    lti: typeof data.lti === 'undefined' ? 'unknown' : field(data, 'lti', 40),
    interest: field(data, 'interest', 40),
    description: field(data, 'description', 3000),
    heard_from: field(data, 'heard_from', 40),
    heard_from_other: field(data, 'heard_from_other', 160).replace(/[\r\n]+/g, ' '),
    consent: data.consent === true
  };
  if (!registration.name || !registration.email || !registration.company || !registration.role || !registration.website || !registration.description) {
    return respond(400, { error: 'Please complete all required fields within the stated length limits.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email)) return respond(400, { error: 'Please enter a valid email address.' });
  try {
    const website = new URL(registration.website);
    if (!['https:', 'http:'].includes(website.protocol) || !website.hostname) throw new Error('Invalid URL');
    registration.website = website.href;
  } catch {
    return respond(400, { error: 'Please enter a complete product or website URL, starting with https://.' });
  }
  if (!Object.hasOwn(INTERESTS, registration.interest) || !Object.hasOwn(LTI, registration.lti)) return respond(400, { error: 'Please choose one of the listed participation and LTI options.' });
  if (!Object.hasOwn(HEARD_FROM, registration.heard_from)) return respond(400, { error: 'Please tell us how you heard about Wistudi.' });
  if (data.heard_from_other !== undefined && (typeof data.heard_from_other !== 'string' || data.heard_from_other.trim().length > 160)) return respond(400, { error: 'Please keep your referral answer within 160 characters.' });
  if (registration.heard_from === 'other' && !registration.heard_from_other) return respond(400, { error: 'Please specify how you heard about Wistudi.' });
  if (registration.heard_from !== 'other') registration.heard_from_other = '';
  if (!registration.consent) return respond(400, { error: 'Please agree that Wistudi may contact you about this request.' });
  try {
    await storeDemoDayRegistration(env, 'partner', PAGE, registration, data.analytics_visit);
  } catch (error) {
    console.error('Demo Day partner registration storage failed:', error?.message || 'database unavailable');
    return respond(503, { error: 'Your details could not be saved, so Wistudi has not received the application. Please try again or email partner@wistudi.com.' });
  }
  const confirmation = [
    `Hi ${registration.name},`, '',
    'We have received your Wistudi Demo Day 2026 partner interest request.',
    `Company: ${registration.company}`,
    `Interest: ${INTERESTS[registration.interest]}`, '',
    'Our team will review the details and contact you about next steps.',
    'A showcase slot is confirmed only after we agree it with you.',
    'The online event is on 17 December 2026, 14:00–16:00 Vietnam time (GMT+7).',
    `Partner page: ${PAGE}`
  ].join('\n');

  const notification = [
    `${EVENT} — partner interest`, '',
    `Name: ${registration.name}`,
    `Email: ${registration.email}`,
    `Company: ${registration.company}`,
    `Role: ${registration.role}`,
    `Product / website: ${registration.website}`,
    `LTI support: ${LTI[registration.lti]}`,
    `Participation interest: ${INTERESTS[registration.interest]}`,
    `How they heard about Wistudi: ${HEARD_FROM[registration.heard_from]}${registration.heard_from === 'other' ? ` — ${registration.heard_from_other}` : ''}`,
    'Contact permission: Agreed', '',
    'About the product:',
    registration.description, '',
    `Event page: ${PAGE}`,
    'Event: 17 December 2026, 14:00–16:00 Vietnam time (GMT+7).',
    'This is a partner interest request. Showcase participation has not yet been confirmed.'
  ].join('\n');

  const [confirmationAccepted, notificationAccepted] = await Promise.all([
    sendDemoDayEmail(env, {
      to: registration.email,
      replyTo: env.DEMO_DAY_REPLY_TO_EMAIL || undefined,
      subject: 'partner interest received',
      text: confirmation,
      category: 'demo-day-partner-confirmation',
      registration
    }),
    sendDemoDayEmail(env, {
      to: env.DEMO_DAY_PARTNERS_TO_EMAIL || 'partner@wistudi.com',
      replyTo: registration.email,
      subject: 'new partner interest',
      text: notification,
      category: 'demo-day-partner-notification',
      registration
    })
  ]);
  return respond(200, { ok: true, confirmation_email_accepted: confirmationAccepted, notification_email_accepted: notificationAccepted });
}
