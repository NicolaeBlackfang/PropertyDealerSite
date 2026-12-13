# Property Dealer Website

A property dealer website built with **Next.js App Router, React, and TypeScript**. It includes public listing pages, an account system, a gated inquiry flow, and an admin panel.

## Stack

- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS
- JSON file storage in `data/`
- Local image uploads in `public/uploads/`

## Project structure

Frontend and backend concerns are kept in separate folders while remaining in the Next.js App Router:

```text
app/
  (public)/        Public frontend pages (home, listings, auth, account)
  admin/           Admin pages + admin server actions
  api/             Backend API route handlers
  layout.tsx       Root layout
components/
  site/            Public frontend components
  auth/            Sign-in, sign-up, and account components
  admin/           Admin UI components
lib/
  shared/          Pure helpers and shared types (safe for client + server)
  server/          Backend-only code: config, storage, auth, users, audit, uploads
styles/            Global Tailwind styles
data/              JSON data and runtime audit log
public/            Static assets and uploaded property images
```

Legacy Express/EJS folders are no longer present.

## Quick start

```bash
npm install
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin/login
- Local admin credentials come from `.env` (`admin@example.com` / `admin123` by default).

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
- Expired archived inquiries are also removed from `data/inquiries.json`; the purge happens lazily on load.

Replies are in-app only while SMTP is a dummy configuration. The storage shape is ready for email notifications later.

### Property details and photos

Admins can write a free-form description (line breaks preserved) and add any number of labelled specification rows, such as floor, facing, parking, utilities, approval, and documents. Area can be entered in sq ft, katha, or shotang. These details appear in a **Property details** grid on the public listing page.

Listing photos can be added in bulk and removed individually from the listing editor. The first remaining photo is the cover. Removed uploads are deleted from `public/uploads/` once no other listing uses them. Public listing pages show photos in a fixed-size slider with thumbnails, a counter, keyboard arrows, and a full-size view.

### Production email

`lib/server/users.ts` logs verification codes locally. Before production, connect an email provider (SMTP, Resend, SES, etc.) inside the signup code path and remove the development code response. The development response is only exposed when `NODE_ENV !== "production"`.

## Data files

| File | Purpose |
|------|---------|
| `data/properties.json` | Listings |
| `data/settings.json` | Site settings |
| `data/inquiries.json` | Inquiries (now tied to user IDs) |
| `data/users.json` | Verified user accounts (scrypt password hashes) |
| `data/pending-signups.json` | Signup verification codes (expire after 10 minutes) |
| `data/audit.log` | Security and admin audit events |

Writes are atomic and keep a small rolling backup in `BACKUP_DIR` (defaults to the OS temp directory), so generated backups do not clutter the repo.

## Security notes

- Passwords are hashed with Node `scrypt`; sessions are signed HMAC cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production).
- Inquiry submission is rate-limited, honeypot-protected, timing-checked, and requires a signed-in account.
- Admin routes use a separate signed session cookie and are protected by `requireAdmin`.
- Security headers and a pragmatic CSP are set in `middleware.ts`.
- Rate limiting is in-memory. For production, use Redis or an edge/WAF rate limiter so limits span instances.
- Serve over HTTPS and enable HSTS at the proxy. Add CAPTCHA if spam persists.
- Set a strong `SESSION_SECRET` and replace the default admin password before deploying.

## Scripts

```bash
npm run dev      # development server
npm run build    # production build
npm run start    # start production build
npm run lint     # placeholder (no linter configured)
npm run format   # Prettier
```
