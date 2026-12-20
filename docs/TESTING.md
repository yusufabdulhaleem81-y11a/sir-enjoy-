# Testing

## Frontend checks

From the project root:

```sh
npm run typecheck
npm run lint
npm run build
```

The app uses Vite's `/api` proxy in development. To test live API integration, run the backend and use the root `.env.example` (`VITE_API_URL=/api/v1`). Confirm the eight public sections, keyboard navigation, image fallbacks, form validation, enquiry success/error states, and admin login/content publish flow at desktop, tablet and mobile widths.

## Backend checks

From `backend/`:

```sh
npm ci
npm run typecheck
npm test
```

Unit tests validate environment security requirements, enquiry validation, section settings and upload byte limits/type signatures. Database-backed integration tests are skipped unless `TEST_DATABASE_URL` is set.

To run the integration suite, provision an isolated PostgreSQL database, apply migrations, seed demo content, and create the disposable admin `admin@sir-enjoy.example`. Create it interactively with `npm run admin:create -- --email admin@sir-enjoy.example --name "Test Admin"`, or non-interactively with `ADMIN_INITIAL_PASSWORD=<disposable password> npm run admin:create -- --email admin@sir-enjoy.example --name "Test Admin"`; set the same password in `TEST_ADMIN_PASSWORD`. Then set:

```text
TEST_DATABASE_URL=postgresql://...
TEST_ADMIN_PASSWORD=<disposable test password>
```

Optionally set `TEST_ADMIN_EMAIL` if using another disposable account. The suite starts the real API and exercises authentication, authorization, draft/publish visibility, CRUD for all content collections, settings, enquiry validation/privacy/rate limiting and status/notes. The suite resets lockout state and changes the test account password. Do not point it at production data: it changes and deletes test records.

## Deployment smoke test

After deployment, call `GET /api/v1/health` and verify `status: "ok"` and `checks.database: "up"`. Then verify a real admin login, save/publish a harmless content edit, confirm it appears in the public bundle, submit an enquiry, and confirm the record is visible only in the authenticated admin.

The current workspace has no configured PostgreSQL service, Cloudinary account or SMTP credentials. Those integrations cannot be live-verified until credentials and a disposable database are supplied.
