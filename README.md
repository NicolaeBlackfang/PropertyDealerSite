# Property Dealer Website

A property dealer website built with **Next.js App Router, React, and TypeScript**. It includes public listing pages, an account system, a gated inquiry flow, and an admin panel.

At a glance:

- **Deployment:** single server (JSON files + local uploads). Read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before scaling to multiple servers.
- **Licence:** [LICENSE](LICENSE) — all rights reserved.
- **Versioned changes:** [GitHub Releases](https://github.com/NicolaeBlackfang/PropertyDealerSite/releases) are generated from `v*` tags.

## Stack

- Next.js 16 (App Router, webpack build)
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
  proxy.ts         Security headers and cross-site write rejection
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
- Local admin credentials come from `frontend/.env` (see `frontend/.env.example`). Change the default email/password before exposing the site.
- Admin sign-in uses only the configured email and password — no OTP, email code, or authenticator app. Use a long, unique password; admin mutations remain protected by CSRF and same-origin checks.
- Public contact details are intentionally blank in the shipped data. Add **business** phone/email/WhatsApp/address later in **Admin → Site settings**; personal details are not included in the repository.

## Accounts and inquiries

Visitors can create an account from `/signup`:

1. Name, email, phone (optional), password, and explicit acceptance of the privacy policy and terms.
2. A 6-digit verification code is issued. In local development the code is shown in the UI because no SMTP server is configured; it is never printed to the server console or written to audit logs.
3. The account is created and signed in after the code is verified, with the consent timestamp saved on the account.

Sign-in (`/signin`) uses email and password without a verification code. Two-step verification applies to signup only.

If a password is forgotten, `/forgot-password` issues a 6-digit reset code and `/reset-password` sets a new password. Codes expire after 10 minutes, allow five attempts, and have a 30-second resend cooldown. The confirmation is the same whether or not the email exists. Signed-in users can also change their password from `/account`. Either flow records `passwordChangedAt`, so older sessions stop working immediately.

An account is required to send an inquiry. The `/api/contact` endpoint enforces this on the server, and signed-in users can see their inquiry history at `/account`. Prefilled name, email, and phone make the form faster while keeping ownership tied to the account. The inquiry form also requires explicit privacy-policy consent, which is stored on the inquiry.

### Privacy and data rights

`/privacy` and `/terms` are public, config-driven pages. Edit their text in **Admin → Site settings → Legal**; blank lines separate paragraphs.

Signed-in users can download their account data as JSON from **/account → Your data** (`GET /api/account/export`). The export includes account details, consent timestamp, inquiries, favourites, activity logs, and any deletion requests. The same panel can submit a deletion request (`POST /api/account/delete-request`); requests appear in **Admin → Privacy requests** for review and status updates. Deletion is a manual owner action, not an automatic account wipe.

### About page content

The public `/about` page is config-driven: its paragraphs come from `aboutText` in `backend/data/settings.json`, and blank lines separate paragraphs. Edit it in **Admin → Site settings → About page** to change the copy without a code deploy. The shipped copy is generic business text; personal details are not included.

### User control board and activity logs

**Admin → Users** lists every account with a green dot for recently active users and a gray dot for offline users. A user counts as online when a heartbeat arrived in the last 2 minutes; the browser sends one every 30 seconds while signed in and reports offline on sign-out. The **View logs** button opens an admin-only page showing that account’s email and its activity history. Customers do **not** get a log viewer: `/account/<their-id>` remains owner-only but contains only their inquiries, favourites, and settings.

Activity logs are read-only, admin-only, kept for 15 days in `backend/data/user-logs.json`, and are separate from the 30-day global admin audit log. The activity log only receives events prefixed with `user.` that carry a user ID; secret-like fields are redacted before copying. **No IP address is stored in activity logs, audit logs, inquiries, or presence, and no IP address is rendered anywhere in the UI.** Presence stores only `lastSeenAt`.

### Abuse rate limiting (no stored IP)

Rate limiting needs a stable client key, so the request address is resolved only in memory and immediately converted to a one-way HMAC key. That key is used for throttling and is never written to a file, log, or UI. Configure `IP_TRUST_MODE` in `frontend/.env` to match the deployment:

- `none` (default): use the direct socket address from Next.js. Correct for local development; no public IP exists on localhost.
- `cloudflare`: read `CF-Connecting-IP`; only use when every request really passes through Cloudflare and the origin is firewalled to Cloudflare IPs.
- `x-real-ip`: read `X-Real-IP`; only when your own reverse proxy overwrites that header.
- `xff`: read `X-Forwarded-For` and skip `TRUST_PROXY_HOPS` trusted hops to pick the public client IP.

Raw `X-Forwarded-For` is client-controlled and is **not** trusted by default.

### More than one backend/database

This repository is a local single-node demo. It writes JSON files under `backend/data/`, uploads under `frontend/public/uploads/`, and keeps audit/presence logs in process-local files. With multiple servers, each server will have a different copy unless you move **all** of that state to a shared database/object store and use the same `SESSION_SECRET` on every instance. There is no built-in "which server has my data" locator because no data is partitioned today.

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for the VPS/own-server setup and the full multi-server migration checklist (shared database, object storage, Redis rate limits, proxy trust, and rolling deploys). **Admin → Deployment** shows a safe, admin-only status summary with no secrets.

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

The admin dashboard includes listing/inquiry counts, a lead pipeline, popular listings by inquiries and views, saved/view totals, and cards showing recent notification and audit activity. **Admin → Notifications** shows the local outbox and supports deleting individual records or clearing the whole outbox. **Admin → Audit viewer** supports search, event filtering, and pagination at 25 events per page over `backend/data/audit.log`. Audit writes redact secret-like fields (passwords, codes, tokens, cookies, signatures, CSRF values), and the log is pruned to 30 days or the most recent 2,000 entries; the viewer is admin-only via middleware and route checks.

New inquiries, admin replies, and customer replies queue email and WhatsApp records. Without a provider these remain in `backend/data/notifications.json`; set `NOTIFICATION_WEBHOOK_URL` to POST each queued record to an external webhook and record its delivery status.

The global logo is a fixed asset (`frontend/app/icon.svg`), not a URL setting. Replace that file to change the site logo. `/services` shows configured service cards; when none are configured it shows a friendly empty state with contact/WhatsApp actions instead of a blank page.

For maps, admins can paste either a normal Google Maps share link (`google.com/maps/place/…`) or the full iframe embed code into the listing form or site settings. Both are converted to a `?output=embed` URL at load/save time because ordinary Maps pages send `X-Frame-Options: SAMEORIGIN` and cannot be shown inside an iframe.

### Production email

Local development returns signup and reset codes in the UI only. Before production, connect an email provider (SMTP, Resend, SES, etc.) inside the signup and password-reset code paths; the development response is omitted when `NODE_ENV = "production"`. Codes are HMAC-hashed at rest, never logged, and are held in ignored runtime files under `backend/data/`.

## Data files

| File | Purpose |
|------|---------|
| `backend/data/properties.json` | Listings |
| `backend/data/settings.json` | Site settings |
| `backend/data/inquiries.json` | Inquiries (includes message threads; tied to user IDs) |
| `backend/data/users.json` | Customer accounts (scrypt password hashes) |
| `backend/data/pending-signups.json` | Temporary unverified signup records (ignored by git) |
| `backend/data/password-resets.json` | Temporary hashed password-reset requests (ignored by git) |
| `backend/data/audit.log` | Local auth/admin/audit events with redacted fields (ignored by git) |
| `backend/data/favorites.json` | Per-user saved property slugs (ignored by git) |
| `backend/data/views.json` | Property view counters (ignored by git) |
| `backend/data/notifications.json` | Local notification outbox (ignored by git) |
| `backend/data/presence.json` | Latest heartbeat timestamps for the user control board (ignored by git) |
| `backend/data/user-logs.json` | Per-user activity logs, kept 15 days (ignored by git) |
| `backend/data/delete-requests.json` | Customer account deletion requests (ignored by git) |

Backups are written to the OS temp directory by default (`/tmp/property-site-backups` on Linux, override with `BACKUP_DIR`).

## Environment

Copy `frontend/.env.example` to `frontend/.env` and set values. Important keys:

- `SESSION_SECRET` (long random value)
- `ADMIN_EMAIL` + `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`)
- `SITE_URL`; optional public contact values (`WHATSAPP_NUMBER`, `PHONE_NUMBER`, `CONTACT_EMAIL`) stay blank by default
- `DEPLOYMENT_ID`, `DATA_REGION` (optional descriptive labels, never secrets or user locations)
- `NOTIFICATION_WEBHOOK_URL` (optional external delivery for the notification outbox)
- SMTP/DB/Cloudinary placeholders are present for future wiring
- `IP_TRUST_MODE` and `TRUST_PROXY_HOPS` control the in-memory rate-limit key; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## CI checks

`.github/workflows/ci.yml` runs dependency audit, root/frontend typechecks, the production build, browser-bundle privacy check, and Playwright smoke/security tests against a started production server. Start the app separately for local runs; see `frontend/tests/README.md`. Workflow files require a GitHub token with `workflow` scope to push; if the current publishing token lacks it, keep them local until credentials are updated.

## Licence

All rights reserved. See [LICENSE](LICENSE). This repository is **not** open source: no copying, redistribution, or derivative works are permitted without written permission from the copyright holder.

## Releases and packages

Create a versioned release by pushing a tag:

```bash
git tag -a v0.3.0 -m "Release v0.3.0"
git push origin v0.3.0
```

After pushing the tag, create the release with `gh release create v0.3.0 --title v0.3.0 --generate-notes`; notes are generated from commits since the previous release. An automated tag-triggered workflow can be added later if your publishing credentials allow workflow files. Use releases to record what changed and which commit was deployed on a VPS.

**GitHub Packages is not used.** There is no container image to publish yet, so a package registry would add noise without value. Add a Dockerfile and a GHCR workflow only if the app starts shipping as a container. For one server, a tag, a release note, and the update steps in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) are sufficient.

## Security notes

- Admin and user sessions use separate signed `httpOnly` cookies (`adm`, `usr`).
- Admin sign-in uses a single email/password check; every admin mutation checks a signed session CSRF token and same-origin headers.
- Cross-site state changes are rejected at the edge by `frontend/proxy.ts`; all API/action writes require a same-origin request.
- Passwords are hashed with Node `scrypt` (no plain-text passwords stored).
- Signup verification codes are HMAC-hashed with expiry and attempt limits.
- Customer inquiry access is ownership-checked by user ID/email.
- Inquiries and signup endpoints are rate-limited with in-memory, per-process counters (Redis is required before running multiple servers).
- No IP address is stored, displayed, or written to logs; only a one-way transient key is used for throttling.
- Image and video uploads are validated by size/type and magic bytes.
- Security headers are set in `frontend/proxy.ts` (Next.js 16 middleware convention).
- No secrets are committed; `.env` files are ignored. `npm run check:privacy` scans browser bundles for leaked personal/secret values after a build.

## Scripts

Run from `frontend/`:

```bash
npm run dev
npm run build
npm run start
npm run format
npm run format:check
npm run check:privacy   # after build: scans browser bundles for leaked personal/secret values
npm run test:e2e        # Playwright smoke/security tests; start the app first
```

Playwright Chromium must be installed once with `npx playwright install chromium`. The admin smoke test reads credentials from `frontend/.env` or process env and signs in with email/password only.
