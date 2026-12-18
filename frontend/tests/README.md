# Frontend smoke and security tests (Playwright)

These tests do **not** start the app server, install dependencies, or modify app code. Start the server separately, then run the suite.

## Prerequisites

- Frontend dependencies are installed (`@playwright/test` is in `frontend/package.json`).
- Playwright Chromium is installed: `npx playwright install chromium`.
- A running app server to test against.

## Run

1. Start the production server from `frontend/`:

   ```bash
   npm run build
   npm run start
   ```

2. In another terminal, run the suite from `frontend/`:

   ```bash
   npm run test:e2e
   ```

By default tests target `http://127.0.0.1:3000`.

## Configuration

- `BASE_URL` — override the target URL.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — used by the authenticated admin smoke test. If missing, that test skips.
- For local convenience, `frontend/playwright.config.ts` and the helpers also read values from `frontend/.env` when process env vars are not set.
- Hash-only admin setups (`ADMIN_PASSWORD_HASH` without `ADMIN_PASSWORD`) skip the authenticated test because the login form requires a password.

## Coverage

- Public home, properties, about, privacy, terms, and sign-in pages render without browser console errors.
- Unauthenticated `/account`, `/account/<id>`, and admin routes redirect correctly.
- Mobile nav drawer opens and the page has no horizontal overflow.
- Account export and deletion-request APIs reject unauthenticated callers.
- Cross-site state changes receive HTTP 403.
- Signup rejects requests without explicit privacy consent.
- Admin login (when credentials are available): signs in with email/password, visits dashboard/deployment/users, signs out, and confirms protected routes remain guarded.

## Notes

- Console error collection is strict but ignores obvious favicon noise.
- No real secrets or personal data are included in tests.
