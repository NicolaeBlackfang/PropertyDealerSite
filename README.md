# Property Dealer Website

A property dealer website built with **Next.js App Router, React, and TypeScript**. It includes public listing pages, an account system, a gated inquiry flow, and an admin panel.

## Stack

- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS
- JSON file storage in `backend/data/`
- Local image uploads in `frontend/public/uploads/`

## Project structure

The project is split into frontend, backend, and shared folders at the repo root:

```text
frontend/
  app/             Next.js App Router pages/layouts and thin route wrappers
  components/      UI components (site, auth, admin, account)
  styles/          Global Tailwind styles
  public/          Static assets and uploaded property images
  middleware.ts    Security headers
  package.json     Next.js app scripts/dependencies

backend/
  server/          Server-side code: config, JSON store, auth, users, data, messages, uploads, audit
  api/             Backend request handlers used by Next.js route wrappers
  actions/         Server actions (admin)
  data/            JSON data files (runtime)

shared/
  types.ts         Shared TypeScript types
  text.ts          Shared text/validation helpers
  format.ts        Shared formatting helpers
```

Notes:
- Next.js still requires `frontend/app/` for routing, so frontend route files are thin wrappers that import backend handlers/actions.
- `backend/server/` contains the actual backend business logic and data access.
- `shared/` contains code used by both sides.
- Open the repository root in VS Code. Root `tsconfig.json` covers `backend/` and `shared/`; `frontend/tsconfig.json` covers the Next.js app. This keeps editor diagnostics aligned with the build.

## Quick start

Run commands from `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin/login
- Local admin credentials come from `frontend/.env` (`admin@example.com` / `admin123` by default).

## Accounts and inquiries

Visitors can create an account from `/signup`:

1. Name, email, phone (optional), and password.
2. A 6-digit verification code is issued. In local development the code is shown in the UI and printed to the server console because no SMTP server is configured.
3. The account is created and signed in after the code is verified.

Sign-in (`/signin`) uses email and password without a verification code. Two-step verification applies to signup only.

An account is required to send an inquiry. The `/api/contact` endpoint enforces this on the server, and signed-in users can see their inquiry history at `/account`. Prefilled name, email, and phone make the form faster while keeping ownership tied to the account.

### Conversations

Each inquiry now keeps a message thread instead of a single message:

- The customer's first message starts the thread.
- The admin replies from **Admin → Inquiries**, and the customer gets an unread indicator.
- Customers reply from `/account`; a reply reopens a closed conversation.
- Old single-message inquiries are migrated automatically when loaded: the original message becomes the first thread message.
- Customer replies go through `POST /api/inquiries/[id]` with an ownership check; admin replies use a server action.
- Deleting a closed inquiry from the admin console removes it from the admin view immediately. The customer's copy stays in `/account` as a read-only **archived** thread for **7 days**, then it is deleted automatically the next time inquiries are loaded. No cron job is required.
- Expired archived inquiries are also removed from `backend/data/inquiries.json`; the purge happens lazily on load.

Replies are in-app only while SMTP is a dummy configuration. The storage shape is ready for email notifications later.

### Property details and photos

Admins can write a free-form description (line breaks preserved) and add any number of labelled specification rows, such as floor, facing, parking, utilities, approval, and documents. Area can be entered in sq ft, katha, or shotang. These details appear in a **Property details** grid on the public listing page.

Listing photos can be added in bulk and removed individually from the listing editor. The first remaining photo is the cover. Removed uploads are deleted from `frontend/public/uploads/` once no other listing uses them. Public listing pages show photos in a fixed-size slider with thumbnails, a counter, keyboard arrows, and a full-size view.

The public properties page shows **9 listings per page** with previous/next controls, numbered pages, and filters preserved while paginating. It also supports sorting, removable active-filter chips, and a map view.

### Discovery and comparisons

- Signed-in visitors can save properties with the heart control; saved listings appear at `/account`.
- Visitors can add up to three listings to a comparison tray and review them side by side at `/compare`.
- Property pages show similar listings and a browser-local **recently viewed** strip. Server-side view counts feed the admin analytics.
- Listings can include a video tour (YouTube/Vimeo/direct file or local upload) and separate floor-plan images.
- Public pages have an English/Bangla switch stored in a cookie; translated navigation, filters, property cards, and detail labels follow the selection.
- SEO basics include per-property metadata/Open Graph data, `sitemap.xml`, `robots.txt`, and a shared social image.

### Admin analytics and notifications

The admin dashboard includes listing/inquiry counts, a lead pipeline, popular listings by inquiries and views, saved/view totals, and cards showing recent notification and audit activity. **Admin → Notifications** shows the local outbox, and **Admin → Audit viewer** supports search and event filtering over `backend/data/audit.log`.

New inquiries, admin replies, and customer replies queue email and WhatsApp records. Without a provider these remain in `backend/data/notifications.json`; set `NOTIFICATION_WEBHOOK_URL` to POST each queued record to an external webhook and record its delivery status.

### Production email

`backend/server/users.ts` logs verification codes locally. Before production, connect an email provider (SMTP, Resend, SES, etc.) inside the signup code path and remove the development code response. The development response is only exposed when `NODE_ENV !== "production"`.

## Data files

| File | Purpose |
|------|---------|
| `backend/data/properties.json` | Listings |
| `backend/data/settings.json` | Site settings |
| `backend/data/inquiries.json` | Inquiries (includes message threads; tied to user IDs) |
| `backend/data/users.json` | Customer accounts (scrypt password hashes) |
| `backend/data/pending-signups.json` | Temporary unverified signup records |
| `backend/data/audit.log` | Local auth/admin/audit events (ignored by git) |
| `backend/data/favorites.json` | Per-user saved property slugs (ignored by git) |
| `backend/data/views.json` | Property view counters (ignored by git) |
| `backend/data/notifications.json` | Local notification outbox (ignored by git) |

Backups are written to the OS temp directory by default (`/tmp/property-site-backups` on Linux, override with `BACKUP_DIR`).

## Environment

Copy `frontend/.env.example` to `frontend/.env` and set values. Important keys:

- `SESSION_SECRET` (long random value)
- `ADMIN_EMAIL` + `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`)
- `SITE_URL`, `WHATSAPP_NUMBER`, `PHONE_NUMBER`
- `NOTIFICATION_WEBHOOK_URL` (optional external delivery for the notification outbox)
- SMTP/DB/Cloudinary placeholders are present for future wiring

## Security notes

- Admin and user sessions use separate signed `httpOnly` cookies (`adm`, `usr`).
- Passwords are hashed with Node `scrypt` (no plain-text passwords stored).
- Signup verification codes are HMAC-hashed with expiry and attempt limits.
- Customer inquiry access is ownership-checked by user ID/email.
- Inquiries and signup endpoints are rate-limited.
- Image and video uploads are validated by size/type and magic bytes.
- Security headers are set in `frontend/middleware.ts`.
- No secrets are committed; `.env` files are ignored.

## Scripts

Run from `frontend/`:

```bash
npm run dev
npm run build
npm run start
npm run format
npm run format:check
```
