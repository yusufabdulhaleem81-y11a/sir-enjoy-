# Sir Enjoy — Executive Portfolio

A Futuristic Executive Luxury portfolio concept for Sir Enjoy. The project keeps the approved dark espresso / walnut / bronze visual system and eight public sections, and now includes a Fastify/PostgreSQL API, protected admin CMS, Cloudinary media uploads and a private enquiry workflow.

> **Content integrity:** Biography, career, ventures, awards, publications and contact links in the included demo seed are fictional placeholders for layout review. They are explicitly labelled as demo content. Replace with verified material before public launch; do not present demo claims as facts.

## Stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, Motion for React, Lucide React |
| Backend | Node.js, TypeScript, Fastify REST API |
| Database | PostgreSQL with SQL migrations |
| Media | Server-validated uploads to Cloudinary |
| Deployment targets | Vercel (frontend), Render (API), Supabase (PostgreSQL) |

## Project layout

```text
src/                 Public website, admin UI, API client and data provider
backend/src/         Fastify application, authentication, API routes and CLI
backend/migrations/  PostgreSQL schema migrations
backend/test/        Unit and database-backed integration tests
docs/                Architecture, API, deployment and testing guides
public/images/       Approved demo photography and local SVG fallback
```

The public website contains Home, About, Career Journey, Ventures & Businesses, Achievements, Media & Publications, Contact and Footer. Published CMS data is loaded from the API; when the API responds but published profile content is missing, the explicitly labelled local concept content is shown as a preview. If the API cannot be reached, an availability message is shown.

## Local development

Prerequisites: Node.js 22.12+ and npm 10+. PostgreSQL is required for the backend. A running backend is optional for previewing the public concept site.

1. Install frontend packages and copy `.env.example` to `.env.local`:

   ```sh
   npm ci
   npm run dev
   ```

   Vite proxies `/api` to `http://localhost:8787`; keep `VITE_API_URL=/api/v1` for local work.

2. Configure PostgreSQL and the backend:

   ```sh
   cd backend
   npm ci
   ```

   Copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL`, and set the local frontend origin in `CORS_ORIGINS`. Never commit either real `.env` file.

3. Apply migrations, optionally load the concept demo data, and create an owner account:

   ```sh
   npm run migrate
   npm run seed:demo
   npm run admin:create -- --email owner@example.com --name "Site Owner"
   ```

   The initial-admin CLI prompts for the password without echoing it; for non-interactive provisioning (CI, servers without a TTY) set `ADMIN_INITIAL_PASSWORD` instead. Use only a verified admin email and a unique password. `seed:demo` writes clearly labelled placeholder content and should not be used to represent verified biography or business history.

4. Run the API in a second terminal:

   ```sh
   npm run dev
   ```

   The API listens at `http://localhost:8787`; health check: `/api/v1/health`. Sign in to the CMS at `http://localhost:5173/admin`.

## Quality checks

Frontend, from the project root:

```sh
npm run typecheck
npm run lint
npm run build
```

Backend, from `backend/`:

```sh
npm run typecheck
npm test
```

Unit tests run without PostgreSQL. Set `TEST_DATABASE_URL` and `TEST_ADMIN_PASSWORD` to a disposable database/admin account to run the end-to-end backend integration suite. See [Testing](./docs/TESTING.md).

## Configuration and integrations

- Frontend: `VITE_API_URL=/api/v1` for Vercel; `vercel.json` proxies API requests to Render.
- Backend: see [`backend/.env.example`](./backend/.env.example) for database, origin, cookie, rate-limit, upload, Cloudinary and SMTP variables.
- Cloudinary uploads remain unavailable until all three server variables (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) are configured.
- SMTP is required for password-reset emails; enquiry email alerts are optional. Enquiries are stored first; no message is represented as delivered unless the SMTP provider accepts it.
- Admin credentials are created with the CLI and are never embedded in the repository or frontend.

## Deployment

Deployment configuration and instructions are in [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md), with `render.yaml` for the Render API blueprint and `vercel.json` for direct `/admin` SPA navigation. Supabase provides the production PostgreSQL database. Configure the Supabase connection string, production API origin, exact CORS origins, HTTPS cookie settings, Cloudinary and SMTP credentials in the hosting providers' environment settings.

No hosted deployment has been run or verified from this workspace.

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [API reference](./docs/API.md)
- [Deployment preparation](./docs/DEPLOYMENT.md)
- [Testing guide](./docs/TESTING.md)
- [Content management](./docs/CONTENT-MANAGEMENT.md)

## Image fallback and credits

`SmartImage` first tries the provided asset, then `/images/placeholder.svg`, then a CSS/icon fallback if even that SVG fails. Included demo photographs are stock placeholders and do not depict Sir Enjoy. Replace them with approved media before launch.
