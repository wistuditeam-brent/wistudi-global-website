# Wistudi Demo Day 2026 registration capture

The attendee form at `/demo-day-2026/` and partner form at `/demo-day-2026/partners/` save valid submissions to the `demo_day_registrations` table in a D1 database attached to the global website's existing Cloudflare Pages project.

## Production setup

1. Create a D1 database in the Cloudflare account that hosts the global website.
2. Bind it to the global Pages project with binding name `DEMO_DAY_REGISTRATIONS_DB`.
3. Apply `migrations/0001_demo_day_registrations.sql` to the production database.
4. Add `DEMO_DAY_REGISTRATIONS_ADMIN_TOKEN` as a production secret with at least 32 random bytes.
5. Deploy after the database binding, migration and secret are in place.

Use a separate database and the same migration in Preview. Never use a Preview database for live registrations.

## Capture behavior

Each API validates the form and writes to D1 before attempting a Resend alert. If the database write fails, the page receives an error and does not claim that the registration was received. If Resend is unavailable, suppresses or rejects an alert, the saved record remains valid and the form still confirms receipt. Resend is not the record of truth.

A repeat submission for the same email and form type updates the saved record, avoiding duplicate registrants. Attendee registrations and partner applications are separate record types.

## Staff list and CSV

Open `/demo-day-2026/registrations/`, enter the admin token, and load all records or filter to attendee registrations or partner applications. The token is sent only in an HTTPS Authorization header and is not put in the URL or saved in browser storage. The page downloads CSV on request.

The export API is `GET /api/demo-day-registrations`, protected by `DEMO_DAY_REGISTRATIONS_ADMIN_TOKEN`. It returns no registration data without a valid bearer token. Rotate the Cloudflare secret if it is exposed.
