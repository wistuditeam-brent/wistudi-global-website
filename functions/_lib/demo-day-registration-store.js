const EVENT_KEY = 'demo-day-2026';
const EVENT_NAME = 'Wistudi Demo Day 2026';
const FORM_TYPES = new Set(['attendee', 'partner']);

export async function storeDemoDayRegistration(env, formType, page, registration, analyticsVisit) {
  const db = env?.DEMO_DAY_REGISTRATIONS_DB;
  if (!db || typeof db.prepare !== 'function') throw new Error('Demo Day database binding unavailable.');
  if (!FORM_TYPES.has(formType)) throw new Error('Unsupported Demo Day registration type.');

  const timestamp = new Date().toISOString();
  const result = await db.prepare(
    'INSERT INTO demo_day_registrations ' +
    '(id,event_key,event_name,form_type,source_page,email,name,data_json,created_at,updated_at) ' +
    'VALUES (?,?,?,?,?,?,?,?,?,?) ' +
    'ON CONFLICT(event_key,form_type,email) DO UPDATE SET ' +
    'event_name=excluded.event_name,source_page=excluded.source_page,name=excluded.name,' +
    'data_json=excluded.data_json,updated_at=excluded.updated_at'
  ).bind(
    crypto.randomUUID(), EVENT_KEY, EVENT_NAME, formType, page, registration.email,
    registration.name, JSON.stringify(registration), timestamp, timestamp
  ).run();

  if (result?.success === false) throw new Error('Demo Day registration database write failed.');
  // Analytics never controls whether a registration is saved. Only a previously
  // consented tracked visit may be marked converted; no personal data is sent.
  if (typeof analyticsVisit==='string' && /^[0-9a-f-]{36}$/i.test(analyticsVisit)) {
    try { await db.prepare('UPDATE demo_day_analytics_visits SET registered=1,started=1 WHERE form_type=? AND visit_id=?').bind(formType,analyticsVisit).run(); } catch {}
  }
  return { ok: true };
}
