# Testing plan

The current implementation test commands and database prerequisites are documented in [TESTING.md](./TESTING.md). This document records the verification matrix expected before release; it is not a claim that every hosted or credential-dependent scenario has been executed.

## Frontend

- Production build, strict TypeScript check and ESLint.
- Verify all eight sections, internal links, desktop/tablet/mobile layouts and no horizontal overflow.
- Keyboard check skip link, mobile menu open/close, Escape handling, focus return, focus trap and scroll lock.
- Force both source-image and local-SVG fallback failures and verify the CSS/icon fallback.
- Exercise required/email/URL/message validation and successful/error contact submission against a test API.
- Verify `/admin` login, each CMS module, validation errors, draft preview, publish/unpublish and logout.

## Backend

- Unit tests for configuration security, input validation, image type/size checks and all eight section toggles.
- With disposable PostgreSQL: migration idempotency, DB health, login/logout, cookie settings, lockout, authorization for every admin route, CRUD/draft visibility, media upload/deletion, enquiries, private notes/statuses, rate limits and public privacy.
- With test Cloudinary credentials: accepted image types, oversize and mismatched payload rejection, metadata persistence and remote deletion.
- With test SMTP credentials: notification accepted and delivery failure logged without losing the stored enquiry.

## End-to-end and deployment

- Log in, edit and publish a profile field, verify the public site refreshes from the published bundle.
- Submit an enquiry from the public contact form, then locate it in admin, mark it read, add a private note and update its status.
- Verify unauthenticated requests cannot read admin settings, account, media, activity, content drafts or enquiries.
- Check Supabase database readiness, Render API health, Vercel direct `/admin` navigation, production CORS and secure cookie behavior using HTTPS.

See the testing guide for current environment availability and commands.
