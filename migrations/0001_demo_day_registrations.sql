CREATE TABLE IF NOT EXISTS demo_day_registrations (
  id TEXT PRIMARY KEY,
  event_key TEXT NOT NULL,
  event_name TEXT NOT NULL,
  form_type TEXT NOT NULL CHECK (form_type IN ('attendee', 'partner')),
  source_page TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  name TEXT NOT NULL,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (event_key, form_type, email)
);

CREATE INDEX IF NOT EXISTS idx_demo_day_registrations_type_created
  ON demo_day_registrations (form_type, created_at DESC);

CREATE VIEW IF NOT EXISTS demo_day_attendee_list AS
SELECT created_at AS submitted_at_utc, name, email,
  json_extract(data_json, '$.phone') AS phone,
  json_extract(data_json, '$.organisation') AS organisation,
  json_extract(data_json, '$.role') AS role,
  json_extract(data_json, '$.organisation_type') AS organisation_type,
  json_extract(data_json, '$.sessions') AS sessions,
  json_extract(data_json, '$.interests') AS areas_of_interest,
  json_extract(data_json, '$.follow_up') AS follow_up_requested,
  json_extract(data_json, '$.locale') AS preferred_language,
  source_page, updated_at
FROM demo_day_registrations
WHERE event_key = 'demo-day-2026' AND form_type = 'attendee';

CREATE VIEW IF NOT EXISTS demo_day_partner_list AS
SELECT created_at AS submitted_at_utc, name, email,
  json_extract(data_json, '$.company') AS company,
  json_extract(data_json, '$.role') AS role,
  json_extract(data_json, '$.website') AS product_website,
  json_extract(data_json, '$.lti') AS lti_support,
  json_extract(data_json, '$.interest') AS participation_interest,
  json_extract(data_json, '$.heard_from') AS how_they_heard,
  json_extract(data_json, '$.heard_from_other') AS other_referral_source,
  json_extract(data_json, '$.description') AS product_description,
  source_page, updated_at
FROM demo_day_registrations
WHERE event_key = 'demo-day-2026' AND form_type = 'partner';
