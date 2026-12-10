# Wistudi Demo Day 2026 registration capture

The attendee form at `/demo-day-2026/` and the EdTech partner form at `/demo-day-2026/partners/` save valid submissions to the `demo_day_registrations` table in the dedicated D1 database `wistudi-demo-day-2026-registrations` attached to the global website's Cloudflare Pages project.

## Production setup

The Cloudflare Pages production binding is `DEMO_DAY_REGISTRATIONS_DB`. Apply `migrations/0001_demo_day_registrations.sql` to the D1 database before deploying functions. Keep a separate database for Preview if forms need to be submitted there. Do not bind Preview to the production registration database.

## Capture behavior

Each form validates and saves the submission before attempting a Resend notification. A failed database write returns an error to the form and does not claim that registration was received. If Resend is unavailable or rejects the notification after a successful save, the form still confirms receipt. The database is the registration record.

A repeat submission for the same email and form type updates the existing record. Attendee registrations and partner applications remain separate. Records submitted before the database deployment cannot be reconstructed from this database.

## Accessing the lists

Sign in to the Cloudflare account hosting `global.wistudi.com`. Open D1 SQLite Database → `wistudi-demo-day-2026-registrations` → Studio. Choose `demo_day_attendee_list` or `demo_day_partner_list` for the flattened lists. The underlying `demo_day_registrations` table contains the complete submitted JSON in `data_json`.

For a read-only query or a later CSV export, select the two views from an authorized Cloudflare session:

```sql
SELECT * FROM demo_day_attendee_list ORDER BY submitted_at_utc DESC;
SELECT * FROM demo_day_partner_list ORDER BY submitted_at_utc DESC;
```

No public registration-list endpoint or separate access key is required. Cloudflare account access controls who can view the data.
