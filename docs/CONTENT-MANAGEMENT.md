# Content management

The portfolio is managed through the authenticated CMS at `/admin`. The API and PostgreSQL database are authoritative for live content; the TypeScript files in `src/data/` provide the clearly labelled fallback concept when the API is unreachable or has not yet been seeded.

## Initial setup

1. Configure PostgreSQL in `backend/.env` and run `npm run migrate` from `backend/`.
2. Optionally run `npm run seed:demo` to create the layout-demo profile, content and settings. These entries are placeholders, not verified claims.
3. Create an owner account with `npm run admin:create -- --email owner@example.com --name "Site Owner"`. Enter the password in the hidden prompt; do not pass it on the command line.
4. Start the API and frontend, then sign in at `/admin`.

## Publishing workflow

- **Profile** and **Contact information** are single records. Save a draft, preview privately, then publish the saved draft.
- **Contact information** supports LinkedIn, X, Facebook, Instagram and YouTube links. Social links marked as placeholders are hidden from the public site.
- **Career**, **Ventures**, **Achievements**, and **Media & publications** are collections. Create/edit records, save as drafts, preview, and publish when ready. Unpublishing hides an item without deleting it.
- **Website settings** apply immediately and control SEO text, the concept notice, and visibility of the eight public sections.
- **Media library** stores uploaded files in Cloudinary. JPEG/JPG, PNG, WebP and AVIF files up to 10 MB are accepted. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` on the backend to enable uploads. Uploads are validated on the server. Select an uploaded image in a content form to associate it.
- **Enquiries** are private. Administrators can search, filter, read details, mark read/unread, update status, add private notes, and delete records.
- **Activity history** records admin changes and enquiry events.

Public content is read from the published API bundle only. Drafts and enquiry data are never returned by public routes.

## Safe content practices

- Use verified biography, career history, ventures, achievements, links and contact details only.
- Mark the concept notice as disabled only after all visible fallback/demo copy and photography has been replaced and approved.
- Add descriptive alt text for every meaningful image.
- Do not place account passwords, database URLs, Cloudinary secrets or SMTP credentials in content, frontend files or checked-in environment files.

## Fallback source files

`src/data/profile.ts`, `career.ts`, `ventures.ts`, `achievements.ts`, `media.ts`, and `contact.ts` are the demonstrator content used when no live API response is available. Keep them clearly marked as demo and avoid replacing them with unverified personal claims.
