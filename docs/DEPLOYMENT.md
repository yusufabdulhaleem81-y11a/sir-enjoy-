# Deployment preparation

## Railway deployment

The repository includes `railway.json` at the frontend root and in `backend/` for two Railway services. Railpack installs dependencies before running the build command, so the build commands only run the project build; do not run `npm ci` again in the build command.

1. Create a PostgreSQL database in the Railway project.
2. Create the API service with **root directory** `backend`, and connect `DATABASE_URL` to the PostgreSQL variable reference.
3. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `TRUST_PROXY=true`, `PASSWORD_COST=12`, and `CORS_ORIGINS` to the exact frontend Railway domain(s).
4. Create the frontend service with **root directory** the repository root.
5. Set `VITE_API_URL=https://<api-domain>/api/v1` on the frontend service.
6. Redeploy both services after adding the final domains.
7. Use the backend Railway shell to run migrations and create the first owner:

   ```sh
   npm run migrate
   npm run admin:create -- --email owner@example.com --name "Site Owner"
   ```

The first administrator password must be entered in the Railway shell prompt; never put it in a repository or deployment command.

## Vercel frontend

1. Import the repository in Vercel and select **Vite**. Keep the project root at the repository root.
2. Set build command `npm run build` and output directory `dist`.
3. Configure `VITE_API_URL` to the deployed API base, for example `https://sir-enjoy-api.onrender.com/api/v1`. This is a public URL, not a secret.
4. `vercel.json` rewrites direct `/admin` and `/admin/` navigation to the SPA. Set the exact Vercel origin in the Render `CORS_ORIGINS` environment variable.
5. Add a custom domain to Vercel and use a sibling API subdomain where possible (for example `www.example.com` and `api.example.com`) to reduce browser third-party-cookie restrictions.

## Render backend and PostgreSQL

`render.yaml` describes the Fastify service, a Render PostgreSQL database, and the health-check path. Review the blueprint and choose the desired plan/region before applying it (a persistent PostgreSQL plan is required for production; free web services may sleep). Render runs `npm ci && npm run build`, then `npm start`; the API applies pending migrations at startup.

Set or verify the following environment values in Render:

- `DATABASE_URL`: provided by the Render database blueprint.
- `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `TRUST_PROXY=true`, `PASSWORD_COST=12`.
- `CORS_ORIGINS`: comma-separated exact production frontend origins only; remove the example domain.
- For media uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, optionally `CLOUDINARY_FOLDER`.
- For password-reset email and optional enquiry notifications: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, optional `SMTP_USER`/`SMTP_PASS`, and `EMAIL_FROM`. Set `FRONTEND_URL` to the exact public site URL so reset links open the deployed admin page.
- `ENQUIRY_NOTIFICATION_EMAIL` is only required for enquiry alerts; it is not used for password resets.

Use Render's private database connection string when the API and database share a region. Never put database, Cloudinary, SMTP, or admin credentials into Vercel variables or frontend code.

For cross-origin Vercel/Render hosting, production session cookies require HTTPS and `SameSite=None; Secure`; exact CORS and mutation-origin checks still apply. Custom domains under the same registrable domain are recommended because browser third-party-cookie blocking can prevent cookies between unrelated `vercel.app` and `onrender.com` sites.

## First administrator

Apply migrations by starting the service or running `npm run migrate` from `backend/` with production `DATABASE_URL`. Create the first owner with `npm run admin:create -- --email owner@example.com --name "Site Owner"` in an interactive terminal; the CLI prompts for the password without echoing it. For non-interactive provisioning, set `ADMIN_INITIAL_PASSWORD` in the one-off process environment and run the same CLI command; never use a password command-line argument or commit credentials.

After creating the admin, remove any temporary provisioning environment variable, sign in at `/admin`, change the password if required, and replace demo content with verified information before public launch. The admin sign-in page includes a password-reset flow; it requires working SMTP settings and sends a single-use link that expires after 30 minutes.

## Deployment status

This repository contains deployment configuration and instructions only. No Vercel or Render deployment has been run or verified.
