# Deployment preparation

## Supabase PostgreSQL

The application uses standard PostgreSQL. Supabase replaces the hosted database provider; it does not replace the Node.js/Fastify API.

1. Create a Supabase project in the intended region.
2. Open **Project Settings > Database** and copy a pooled connection string. Prefer the transaction pooler for serverless-style clients; use IPv6-capable/direct access only when the API host supports it.
3. Replace the placeholder password in the connection string and set it as `DATABASE_URL` on the Render API service.
4. Apply the migrations before or while starting the API:

   ```sh
   cd backend
   DATABASE_URL='postgresql://...' npm run migrate
   ```

   The API also applies pending migrations at startup.
5. Use the same `DATABASE_URL` to create the first owner:

   ```sh
   DATABASE_URL='postgresql://...' npm run admin:create -- --email owner@example.com --name "Site Owner"
   ```

Never commit the Supabase connection string or password.

## Vercel frontend

1. Import the repository in Vercel and select **Vite**. Keep the project root at the repository root.
2. Set build command `npm run build` and output directory `dist`.
3. Configure `VITE_API_URL` to the deployed API base, for example `https://sir-enjoy-api.onrender.com/api/v1`. This is a public URL, not a secret.
4. `vercel.json` rewrites direct `/admin` and `/admin/` navigation to the SPA. Set the exact Vercel origin in the Render `CORS_ORIGINS` environment variable.
5. Add a custom domain to Vercel and use a sibling API subdomain where possible (for example `www.example.com` and `api.example.com`) to reduce browser third-party-cookie restrictions.

## Render backend

`render.yaml` describes the Fastify service and the health-check path. It intentionally does not provision a Render database. The API connects to Supabase through `DATABASE_URL`. Render runs `npm ci && npm run build`, then `npm start`; the API applies pending migrations at startup.

Set or verify the following environment values in Render:

- `DATABASE_URL`: the Supabase PostgreSQL pooled or direct connection string.
- `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `TRUST_PROXY=true`, `PASSWORD_COST=12`.
- `CORS_ORIGINS`: comma-separated exact production frontend origins only; remove the example domain.
- For media uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, optionally `CLOUDINARY_FOLDER`.
- For password-reset email and optional enquiry notifications: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, optional `SMTP_USER`/`SMTP_PASS`, and `EMAIL_FROM`. Set `FRONTEND_URL` to the exact public site URL so reset links open the deployed admin page.
- `ENQUIRY_NOTIFICATION_EMAIL` is only required for enquiry alerts; it is not used for password resets.

Never put database, Cloudinary, SMTP, or admin credentials into Vercel variables or frontend code.

For cross-origin Vercel/Render hosting, production session cookies require HTTPS and `SameSite=None; Secure`; exact CORS and mutation-origin checks still apply. Custom domains under the same registrable domain are recommended because browser third-party-cookie blocking can prevent cookies between unrelated `vercel.app` and `onrender.com` sites.

## First administrator

Apply migrations by starting the service or running `npm run migrate` from `backend/` with production `DATABASE_URL`. Create the first owner with `npm run admin:create -- --email owner@example.com --name "Site Owner"` in an interactive terminal; the CLI prompts for the password without echoing it. For non-interactive provisioning, set `ADMIN_INITIAL_PASSWORD` in the one-off process environment and run the same CLI command; never use a password command-line argument or commit credentials.

After creating the admin, remove any temporary provisioning environment variable, sign in at `/admin`, change the password if required, and replace demo content with verified information before public launch. The admin sign-in page includes a password-reset flow; it requires working SMTP settings and sends a single-use link that expires after 30 minutes.

## Deployment status

This repository contains deployment configuration and instructions only. No Supabase, Vercel or Render deployment has been run or verified.
