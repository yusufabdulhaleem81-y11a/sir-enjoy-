# Architecture

## Runtime shape

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4 and Motion for React. Vercel serves the static `dist/` build and rewrites `/admin` to the SPA entry point.
- **Backend:** Fastify 5 / TypeScript under `backend/`; all routes are versioned under `/api/v1`.
- **Database:** PostgreSQL via `pg`. SQL migrations in `backend/migrations/` are applied on API startup and are tracked in `schema_migrations`.
- **Media:** Admin uploads are streamed through the API. The server validates file size, claimed MIME type and file signature before sending images to Cloudinary. Cloudinary secrets remain server-side.

The public React site loads the published bundle from `GET /api/v1/public/content`. Local demo files remain as an explicitly labelled fallback when the API cannot be reached. Draft data is only returned by authenticated admin endpoints.

## Data flow and privacy

The content collections use live columns and a private `draft_data` JSON field. Saving a draft does not alter live columns; publishing applies the validated draft transactionally. Profile and contact records use the same draft/publish lifecycle. Website settings apply immediately.

Visitors may submit enquiries through `POST /api/v1/public/enquiries`. The API validates input, applies a honeypot and rate limit, stores the message in PostgreSQL, and optionally sends an SMTP notification. There is no public enquiry read route. Admin reads, notes, status updates and deletion require a session.

## Authentication and request security

Passwords use bcrypt. The browser receives a random opaque HTTP-only session cookie; PostgreSQL stores only the SHA-256 token hash. Sessions have idle and absolute expiry. Production cookies require `Secure`; for separate Vercel and Render domains, `SameSite=None` is used with HTTPS and exact CORS/Origin allow-lists.

Fastify adds Helmet headers, structured request logs with cookie/authorization redaction, CORS with credentials, rate limiting, body-size limits and centralized error responses. Admin mutations enforce an allowed request origin. SQL values are parameterized; identifiers used in generated SQL come only from fixed internal maps.

## Database entities

`admin_users`, `admin_sessions`, `profiles`, `career_items`, `ventures`, `achievements`, `publications`, `contact_info`, `site_settings`, `enquiries`, `enquiry_notes`, `media_assets`, and `activity_logs` are created by the initial migration. Primary/foreign keys, status/category constraints, timestamps, triggers and query indexes are defined in the migration.

## External service dependencies

PostgreSQL is mandatory. Cloudinary and SMTP are optional integrations controlled by backend environment variables. Without Cloudinary, image upload reports a clear service-unavailable error; without SMTP, the enquiry remains stored and the API logs that notification delivery is not configured.
