const EVENT = 'Wistudi Demo Day 2026';
const PAGE = 'https://global.wistudi.com/demo-day-2026/';
const MAX_BODY = 16384;
const ORGANISATIONS = Object.freeze({
  'k12': 'K–12 school',
  'higher-education': 'University / college',
  'training': 'Education / training organisation',
  'publisher': 'Publisher / content team',
  'independent': 'Independent educator',
  'other': 'Other'
});
const SESSIONS = Object.freeze({
  'full-event': 'Full event',
  'language': 'Language learning with interactive AI',
  'science': 'Environmental science',
  'biology': 'Human biology'
});
const INTERESTS = Object.freeze({
  'organisation-access': 'Organisation access',
  'team-management': 'Team management',
  'publishing': 'Content creation & publishing',
  'content-conversion': 'AI-assisted content conversion',
  'custom-journeys': 'Custom learning journeys',
  'partner-tools': 'Specialist partner tools'
});
const HEARD_FROM = Object.freeze({
  'wistudi-publishing': 'Wistudi Publishing',
  'edunexus': 'EduNexus',
  'edtech-agency': 'Edtech Agency',
  'other': 'Other'
});

const VI_ERRORS = Object.freeze({
  "Please use the attendee registration form.": "Vui lòng sử dụng form đăng ký tham dự.",
  "Please submit the form from the Wistudi event page.": "Vui lòng gửi form từ trang sự kiện Wistudi.",
  "Please submit the form as JSON.": "Vui lòng gửi đăng ký bằng form trên trang sự kiện.",
  "Your submission is too long.": "Thông tin đăng ký quá dài.",
  "Please check your form details and try again.": "Vui lòng kiểm tra thông tin và thử lại.",
  "Please check your form details.": "Vui lòng kiểm tra thông tin đăng ký.",
  "Please complete your name, email, organisation and role within the stated length limits.": "Vui lòng điền họ tên, email, đơn vị công tác và chức vụ trong giới hạn độ dài cho phép.",
  "Please enter a valid email address so we can send your joining link.": "Vui lòng nhập email hợp lệ để chúng tôi gửi link tham gia.",
  "Please keep your phone / Zalo number within 80 characters.": "Số điện thoại / Zalo không được vượt quá 80 ký tự.",
  "Please select your organisation type.": "Vui lòng chọn loại hình đơn vị.",
  "Please select the full event or at least one demonstration.": "Vui lòng chọn trọn buổi hoặc ít nhất một phiên trình diễn.",
  "Please choose from the listed areas of interest.": "Vui lòng chọn trong danh sách nội dung bạn quan tâm.",
  "Please check your follow-up preference.": "Vui lòng kiểm tra lựa chọn tư vấn riêng.",
  "Please agree that Wistudi may contact you about the event and your selected enquiry.": "Vui lòng đồng ý để Wistudi liên hệ về sự kiện và nhu cầu đã chọn.",
  "Registration is temporarily unavailable. Please contact partner@wistudi.com.": "Hệ thống đăng ký tạm thời chưa khả dụng. Vui lòng liên hệ partner@wistudi.com.",
  "We could not complete your registration. Please try again or email partner@wistudi.com.": "Chưa thể hoàn tất đăng ký. Vui lòng thử lại hoặc gửi email đến partner@wistudi.com.",
  "The registration service could not confirm receipt. Please try again or email partner@wistudi.com.": "Hệ thống chưa xác nhận đã nhận đăng ký. Vui lòng thử lại hoặc gửi email đến partner@wistudi.com.",
  "Please tell us how you heard about Wistudi.": "Vui lòng chọn bạn biết Wistudi qua đâu.",
  "Please specify how you heard about Wistudi.": "Vui lòng cho biết bạn biết Wistudi qua đâu.",
  "Please keep your referral answer within 160 characters.": "Câu trả lời không được vượt quá 160 ký tự.",
  "Please choose English or Vietnamese.": "Vui lòng chọn tiếng Anh hoặc tiếng Việt."
});

const respond = (status, payload, locale) => new Response(JSON.stringify(payload.error && locale === 'vi' ? { ...payload, error: VI_ERRORS[payload.error] || payload.error } : payload), {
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

function choices(value, options, required = false) {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value) || value.length > Object.keys(options).length ||
      value.some(item => typeof item !== 'string' || !Object.hasOwn(options, item))) return null;
  const selected = Object.keys(options).filter(key => value.includes(key));
  return required && !selected.length ? null : selected;
}

async function idempotencyKey(registration) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(registration)));
  return 'demo-day-attendee-2026-' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function onRequest({ request, env }) {
  let locale = /^vi(?:-|,|;|$)/i.test(request.headers.get('accept-language') || '') ? 'vi' : 'en';
  const reply = (status, payload) => respond(status, payload, locale);
  if (request.method !== 'POST') return reply(405, { error: 'Please use the attendee registration form.' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: 'Please submit the form from the Wistudi event page.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return reply(415, { error: 'Please submit the form as JSON.' });
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413, { error: 'Your submission is too long.' });
  let data;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY) return reply(413, { error: 'Your submission is too long.' });
    data = JSON.parse(body);
  } catch {
    return reply(400, { error: 'Please check your form details and try again.' });
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, { error: 'Please check your form details.' });
  if (data.attendee_extra_field) return reply(200, { ok: true });

  if (data.locale !== undefined && !['en', 'vi'].includes(data.locale)) return reply(400, { error: 'Please choose English or Vietnamese.' });
  locale = data.locale || locale;

  const registration = {
    locale,
    name: field(data, 'name', 120).replace(/[\r\n]+/g, ' '),
    email: field(data, 'email', 200).toLowerCase(),
    phone: field(data, 'phone', 80).replace(/[\r\n]+/g, ' '),
    organisation: field(data, 'organisation', 180).replace(/[\r\n]+/g, ' '),
    role: field(data, 'role', 120).replace(/[\r\n]+/g, ' '),
    organisation_type: field(data, 'organisation_type', 40),
    heard_from: field(data, 'heard_from', 40),
    heard_from_other: field(data, 'heard_from_other', 160).replace(/[\\r\\n]+/g, ' '),
    sessions: choices(data.sessions, SESSIONS, true),
    interests: choices(data.interests, INTERESTS),
    follow_up: data.follow_up === true,
    consent: data.consent === true
  };
  if (!registration.name || !registration.email || !registration.organisation || !registration.role) {
    return reply(400, { error: 'Please complete your name, email, organisation and role within the stated length limits.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email)) return reply(400, { error: 'Please enter a valid email address so we can send your joining link.' });
  if (data.phone !== undefined && (typeof data.phone !== 'string' || data.phone.trim().length > 80)) return reply(400, { error: 'Please keep your phone / Zalo number within 80 characters.' });
  if (!Object.hasOwn(ORGANISATIONS, registration.organisation_type)) return reply(400, { error: 'Please select your organisation type.' });
  if (!Object.hasOwn(HEARD_FROM, registration.heard_from)) return reply(400, { error: 'Please tell us how you heard about Wistudi.' });
  if (data.heard_from_other !== undefined && (typeof data.heard_from_other !== 'string' || data.heard_from_other.trim().length > 160)) {
    return reply(400, { error: 'Please keep your referral answer within 160 characters.' });
  }
  if (registration.heard_from === 'other' && !registration.heard_from_other) {
    return reply(400, { error: 'Please specify how you heard about Wistudi.' });
  }
  if (registration.heard_from !== 'other') registration.heard_from_other = '';
  if (!registration.sessions) return reply(400, { error: 'Please select the full event or at least one demonstration.' });
  if (!registration.interests) return reply(400, { error: 'Please choose from the listed areas of interest.' });
  if (data.follow_up !== undefined && typeof data.follow_up !== 'boolean') return reply(400, { error: 'Please check your follow-up preference.' });
  if (!registration.consent) return reply(400, { error: 'Please agree that Wistudi may contact you about the event and your selected enquiry.' });
  if (registration.sessions.includes('full-event')) registration.sessions = ['full-event'];
  if (!String(env.RESEND_API_KEY || '').trim()) return reply(503, { error: 'Registration is temporarily unavailable. Please contact partner@wistudi.com.' });

  const text = [
    `${EVENT} — attendee registration`, '',
    `Name: ${registration.name}`,
    `Preferred correspondence language: ${registration.locale === 'vi' ? 'Tiếng Việt' : 'English'}`,
    `Email: ${registration.email}`,
    `Phone / Zalo: ${registration.phone || 'Not provided'}`,
    `Organisation: ${registration.organisation}`,
    `Role: ${registration.role}`,
    `Organisation type: ${ORGANISATIONS[registration.organisation_type]}`,
    `How they heard about Wistudi: ${HEARD_FROM[registration.heard_from]}${registration.heard_from === 'other' ? ` — ${registration.heard_from_other}` : ''}`,
    `Sessions: ${registration.sessions.map(key => SESSIONS[key]).join('; ')}`,
    `Areas of interest: ${registration.interests.map(key => INTERESTS[key]).join('; ') || 'None selected'}`,
    `Organisation follow-up requested: ${registration.follow_up ? 'Yes' : 'No'}`,
    'Contact permission: Agreed', '',
    'Event: 17 December 2026, 14:00–16:00 Vietnam time (GMT+7).',
    'Online · English · Free with registration.',
    'Send the joining link to the attendee by email closer to 17 December.',
    'Registration is for event attendance. Organisation enquiries are optional and require a separate follow-up.',
    `Event page: ${PAGE}`
  ].join('\n');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': await idempotencyKey(registration)
      },
      body: JSON.stringify({
        from: env.EVENTS_FROM_EMAIL || env.CONTACT_FROM_EMAIL || 'Wistudi Events <events@send.wistudi.com>',
        to: [env.DEMO_DAY_ATTENDEES_TO_EMAIL || env.DEMO_DAY_PARTNERS_TO_EMAIL || 'partner@wistudi.com'],
        reply_to: registration.email,
        subject: `${EVENT} — new attendee registration`,
        text,
        tags: [{ name: 'category', value: 'demo-day-attendee-registration' }]
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      console.error('Demo Day attendee registration delivery failed:', response.status);
      return reply(502, { error: 'We could not complete your registration. Please try again or email partner@wistudi.com.' });
    }
    const provider = await response.json().catch(() => ({}));
    if (!provider.id) return reply(502, { error: 'The registration service could not confirm receipt. Please try again or email partner@wistudi.com.' });
    return reply(200, { ok: true });
  } catch {
    console.error('Demo Day attendee registration delivery was unavailable.');
    return reply(502, { error: 'We could not complete your registration. Please try again or email partner@wistudi.com.' });
  }
}
