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
