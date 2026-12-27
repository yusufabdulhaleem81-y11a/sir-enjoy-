# Technical PRD — Sir Enjoy Portfolio

## Technology

| Concern | Choice |
|---|---|
| Frontend | React + TypeScript, Vite, Tailwind CSS 4 |
| Motion and icons | Motion for React, Lucide React |
| API | Node.js + TypeScript, Fastify REST API (`/api/v1`) |
| Database | PostgreSQL with forward-only SQL migrations |
| Image storage | Cloudinary, through authenticated server-side upload |
| Deployment targets | Vercel frontend, Render API, Supabase PostgreSQL |

No Next.js, Firebase or alternative backend framework is used. Supabase provides managed PostgreSQL only; the application does not use Supabase Auth or client-side database access.

## Architecture

`src/main.tsx` selects the public portfolio or `/admin` CMS. The public site is composed from the existing eight approved sections. `PortfolioProvider` reads the published-only API bundle and retains clearly labelled local demo data as an offline/unseeded fallback.

`backend/src/app.ts` creates the Fastify application, security plugins, environment context, routes and database lifecycle. Routes are grouped into public, authentication and authenticated admin APIs. PostgreSQL queries are parameterized; generated table names come from fixed maps. Migrations run at API startup and through the CLI.

Admin sessions use an opaque random token in an HTTP-only cookie and store only its SHA-256 hash in PostgreSQL. Passwords are bcrypt-hashed. Admin mutations enforce an exact origin allow-list. Production requires secure cookies and a strong password cost.

## Content lifecycle

The database contains profile, career, ventures, achievements, publications, contact, website settings, admin, media, enquiry, private-note and activity tables. Profile/contact and collection drafts are separate from live published values; a public route returns only live/published content. Settings apply immediately.

The public enquiry endpoint validates and rate-limits submissions, checks a honeypot, and stores them privately. Administrators can search, view, mark read/unread, update statuses, add notes and delete. Optional SMTP alerts are sent only when configured and accepted by the provider.

## Media lifecycle

Admin uploads are posted as multipart to the backend. The API checks file size, claimed image MIME type and magic bytes before streaming to Cloudinary. Cloudinary credentials are never sent to the browser. The API stores provider metadata in PostgreSQL and supports metadata editing and deletion.

## Frontend behavior

The existing editorial layout, palette, reveal choreography and anchor navigation remain. API-backed content replaces demo arrays on successful fetch; `SmartImage` recovers from missing source and missing SVG fallback. The mobile menu locks body scrolling, traps keyboard focus, closes with Escape and returns focus without forcing a scroll jump. Reduced-motion preferences remain respected.

## Hosting

Vercel builds `dist/`; `vercel.json` supports direct `/admin` access. Render builds and runs the API, applies SQL migrations on startup, and checks `/api/v1/health`. Supabase provides the production PostgreSQL database through `DATABASE_URL`. Production requires exact frontend origins, HTTPS, Cloudinary credentials for uploads, and optional SMTP credentials for email alerts. See [Deployment](./DEPLOYMENT.md).

## Known environment-dependent items

The workspace has no production database or Cloudinary/SMTP credentials. The backend code, migrations, frontend, and deployment configuration can be built and unit-tested locally; database-backed integration, upload-provider delivery and actual deployment require those external services.
