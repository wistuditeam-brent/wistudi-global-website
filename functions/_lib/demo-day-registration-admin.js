const CSV_COLUMNS = [
  ['form_type','registration_type'],['created_at','submitted_at_utc'],['name','name'],['email','email'],
  ['phone','phone'],['organisation','organisation'],['role','role'],['organisation_type','organisation_type'],
  ['sessions','sessions'],['interests','areas_of_interest'],['follow_up','follow_up_requested'],
  ['company','company'],['website','product_website'],['lti','lti_support'],
  ['interest','participation_interest'],['heard_from','how_they_heard'],
  ['heard_from_other','how_they_heard_other'],['description','product_description'],
  ['consent','contact_consent'],['locale','preferred_language']
];

export async function constantTimeEqual(left, right) {
  const a = new TextEncoder().encode(String(left)), b = new TextEncoder().encode(String(right));
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) mismatch |= (a[i] || 0) ^ (b[i] || 0);
  return mismatch === 0;
}

export function parseRegistration(row) {
  let data = {};
  try { data = JSON.parse(row.data_json || '{}'); } catch {}
  return { id: row.id, event: row.event_name, type: row.form_type, page: row.source_page,
    submitted_at: row.created_at, updated_at: row.updated_at, ...data };
}

function csvCell(value) {
  let text = Array.isArray(value) ? value.join('; ') : value == null ? '' : String(value);
  if (/^[\\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function csvResponse(registrations, type) {
  const header = CSV_COLUMNS.map(([,label]) => csvCell(label)).join(',');
  const rows = registrations.map(row => CSV_COLUMNS.map(([key]) => csvCell(
    key === 'form_type' ? row.type : key === 'created_at' ? row.submitted_at : row[key]
  )).join(','));
  const filename = type === 'all' ? 'wistudi-demo-day-registrations.csv' : 'wistudi-demo-day-' + type + '-registrations.csv';
  return new Response([header,...rows].join('\\r\\n'), { status:200, headers:{
    'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="' + filename + '"',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'
  }});
}
