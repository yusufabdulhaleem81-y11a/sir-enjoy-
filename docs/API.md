# API reference

Base path: `/api/v1`. JSON errors use `{ "error": { "code", "message", "details?" } }`. Admin requests use credentialed HTTP-only cookies; the frontend must send `credentials: "include"`.

## Public

| Method | Route | Description |
|---|---|---|
| GET | `/health` | API and PostgreSQL readiness |
| GET | `/public/content` | Published profile, contact, settings and published collections only |
| POST | `/public/enquiries` | Validate and store a private enquiry; accepts the hidden `_company` honeypot |

Enquiry payload: `fullName`, `email`, optional `organisation`, `enquiryType`, `subject`, `message`, optional `website`. Enquiries are not included in public bundle responses.

## Authentication

| Method | Route | Description |
|---|---|---|
| POST | `/auth/login` | Verify credentials and set the session cookie |
| POST | `/auth/logout` | Revoke the current session and clear the cookie |
| GET | `/auth/me` | Return the current authenticated admin identity |

## Admin

All `/admin/*` routes below require an authenticated administrator.

| Method | Route | Description |
|---|---|---|
| GET | `/admin/overview` | Counts for enquiries, drafts, published content and media |
| GET | `/admin/activity?limit=` | Recent activity log |
| GET/PUT | `/admin/site/profile` | Read or save profile draft (`{ data, publish }`) |
| GET/PUT | `/admin/site/contact` | Read or save contact draft |
| POST | `/admin/site/{profile\|contact}/publish` | Publish the saved single-record draft |
| GET/PUT | `/admin/settings` | Read/update SEO, public-section visibility and concept notice |
| GET | `/admin/content/{career\|ventures\|achievements\|publications}` | Search/filter collection records |
| GET | `/admin/content/{collection}/{id}` | Read one record |
| POST | `/admin/content/{collection}` | Create a draft or published record |
| PUT | `/admin/content/{collection}/{id}` | Save a draft or publish an edit |
| POST | `/admin/content/{collection}/{id}/publish` | Publish or unpublish |
| POST | `/admin/content/{collection}/reorder` | Set display order |
| DELETE | `/admin/content/{collection}/{id}` | Delete a content record |
| GET | `/admin/media` | Search uploaded image metadata |
| POST | `/admin/media` | Multipart image upload (`file` part), validated server-side then stored in Cloudinary |
| PATCH/DELETE | `/admin/media/{id}` | Update metadata or delete image and metadata |
| GET | `/admin/enquiries` | Search and filter private enquiries |
| GET | `/admin/enquiries/{id}` | Read full enquiry and private notes |
| PATCH | `/admin/enquiries/{id}/status` | Set `new`, `read`, `in_progress`, `responded`, `completed` or `archived` |
| PATCH | `/admin/enquiries/{id}/read` | Mark read/unread |
| POST | `/admin/enquiries/{id}/notes` | Add private note |
| DELETE | `/admin/enquiries/{id}` | Delete enquiry |
| GET/PUT | `/admin/account` | Read/update admin display name |
| PUT | `/admin/account/password` | Change password and revoke other sessions |
| POST | `/admin/account/sessions/revoke-others` | Revoke other active sessions |

Content and enquiry list routes accept bounded pagination parameters. Collection queries accept `q` and status filters; enquiry queries accept `q`, `status`, and `read`.

## Operational behavior

- `POST /public/enquiries` returns `201 { ok: true, id }` after database storage; email notification is independent and is not represented as a successful form delivery.
- Invalid input returns `400` with field-level details. Authentication failures return `401`; forbidden origins return `403`; rate limits return `429`.
- Cloudinary operations return `503` if storage is not configured or unavailable.
