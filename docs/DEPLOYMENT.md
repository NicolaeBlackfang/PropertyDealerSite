# Deployment guide

This project currently ships as a **single-server application**. It stores data in JSON files under `backend/data/`, uploads in `frontend/public/uploads/`, and keeps rate-limit counters in process memory. The guide below covers a production-style single VPS/own server first, then what has to change before running more than one server.

## 1. Single VPS / own server (Ubuntu 22.04+)

### Prerequisites

- A server you control, with SSH access and a public IP.
- A domain name pointing at the server (A record; add `www` if you want it).
- Node.js 20+ and npm.
- nginx for TLS termination, certbot for Let's Encrypt certificates.
- A non-root OS user dedicated to the app.

### Install

Run as `root` unless a step uses `sudo -u property`.

```bash
sudo apt update
sudo apt install -y git nginx ufw certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

sudo adduser --disabled-login property
sudo mkdir -p /srv/property-site
sudo chown -R property:property /srv/property-site
sudo -u property git clone <your-repository-url> /srv/property-site
```

Configure the app. **Never put real personal contact details in the repository**; leave public contact values blank unless they are business details you intend to publish.

```bash
sudo -u property cp /srv/property-site/frontend/.env.example /srv/property-site/frontend/.env
sudo -u property nano /srv/property-site/frontend/.env
```

At minimum set:

```text
NODE_ENV=production
SITE_URL=https://example.com
SESSION_SECRET=<long-random-string>
ADMIN_EMAIL=<admin-address>
ADMIN_PASSWORD_HASH=<strong-hash-or-use-ADMIN_PASSWORD-once-then-remove>
IP_TRUST_MODE=x-real-ip
DEPLOYMENT_ID=prod-single-01
DATA_REGION=local
WHATSAPP_NUMBER=
PHONE_NUMBER=
CONTACT_EMAIL=
```

`IP_TRUST_MODE` matters:

- `x-real-ip` when nginx sets `X-Real-IP` from the direct client (normal VPS setup).
- `cloudflare` only when all traffic passes through Cloudflare **and** the origin is firewalled to Cloudflare addresses.
- `xff` only when you control every proxy in the chain and set `TRUST_PROXY_HOPS` correctly.
- `none` for local development; do not use it behind a proxy if you want accurate throttling.

Raw `X-Forwarded-For` is never trusted by default. The resolved address is only used to derive a one-way in-memory key for rate limiting; it is not stored or displayed.

Admin sign-in uses only the configured email/password — no OTP, email code, or authenticator app. Choose a long, unique password. All admin mutations require a signed per-session CSRF token plus same-origin checks, and cookies are `httpOnly`, `SameSite=Lax`, and `Secure` in production.

Build and create the service:

```bash
sudo -u property npm --prefix /srv/property-site/frontend ci
sudo -u property npm --prefix /srv/property-site/frontend run build
sudo nano /etc/systemd/system/property-site.service
```

```ini
[Unit]
Description=Property Dealer Site
After=network.target

[Service]
Type=simple
User=property
Group=property
WorkingDirectory=/srv/property-site/frontend
EnvironmentFile=/srv/property-site/frontend/.env
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/property-site/backend/data /srv/property-site/frontend/public/uploads

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now property-site
sudo journalctl -u property-site -n 50 --no-pager
```

Reverse proxy (`/etc/nginx/sites-available/property-site`):

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/property-site /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d example.com -d www.example.com
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

Verify with `curl -I https://example.com/`, visit `/admin/login`, and check `Admin → Deployment` for a safe summary of the runtime (no secrets or values are shown there).

### Updates and rollback

```bash
sudo -u property git -C /srv/property-site pull
sudo -u property npm --prefix /srv/property-site/frontend ci
sudo -u property npm --prefix /srv/property-site/frontend run build
sudo systemctl restart property-site
```

Keep the previous git commit hash noted before an update so you can `git checkout <hash>` and rebuild if needed. `.env` is git-ignored and survives updates. After a successful deploy, push a `v*` tag to create a GitHub Release with the changes for that deploy (see the README's "Releases and packages" section).

### Files, permissions, backups

- Only the `property` user should be able to write `backend/data/` and `frontend/public/uploads/`.
- `backend/data/` contains user accounts, inquiries, audit, and notification records. Back it up, encrypt the backup, store it off-server, and test a restore.
- Uploaded files live in `frontend/public/uploads/`; include them in backups.
- `frontend/.env` is a secret. Back it up securely, never in the repo or in a public bucket.
- Do not expose port 3000 directly; firewall it and let nginx terminate TLS.

### Privacy check before and after deployment

After a production build, run:

```bash
cd /srv/property-site/frontend
npm run check:privacy
```

It scans the browser bundles for phone-number/email patterns and leaked secret defaults, and checks client source for `console.log`. Signup and reset codes are returned in the UI only in development; they are not printed to the server console or written to logs.

## 2. Connecting multiple servers

Nothing in this repository partitions or shards data today. Every instance would read/write its **own** JSON files and its **own** in-memory rate-limit map, so users would see different data depending on which server answers. Multiple servers are only safe after the shared-state work below is done.

| Concern | Current single-node behaviour | Required for multiple servers |
|---|---|---|
| Listings, users, inquiries, settings, favourites, views | JSON files in `backend/data/` | Shared database (for example PostgreSQL) plus a data-access adapter. No adapter exists yet. |
| Uploaded photos/videos/floor plans | Local `frontend/public/uploads/` | S3-compatible object storage or Cloudinary; serve via CDN. Local disk is not shared. |
| Rate limits | In-memory `Map`, per process | Redis/Upstash with atomic `INCR` + `EXPIRE` so all instances share counters. |
| Sessions | Signed cookies, stateless | Identical `SESSION_SECRET` on every instance. Sticky sessions are not required. |
| Presence/green dots | `presence.json` per instance | Shared DB or Redis; otherwise heartbeat data flickers between servers. |
| Audit and user logs | Local `audit.log`, `user-logs.json` | Central store; keep the 30-day/15-day retention policies. |
| Notification outbox | `notifications.json` per instance | Shared queue or webhook (`NOTIFICATION_WEBHOOK_URL`). |
| HTTPS/proxy | nginx on one host | L7 load balancer; set `IP_TRUST_MODE` to match your proxy chain and lock the origin to the proxy. |
| Secrets | One `frontend/.env` | Same secret values everywhere, delivered by a secrets manager. Do not bake them into images. |

### Migration checklist

1. Introduce a storage interface in `backend/server/` and move each JSON store behind it. Migrate existing JSON data into the shared database once, with a verified backup.
2. Replace `backend/server/rateLimit.ts` with a Redis-backed limiter using the same hashed client key, so no raw address is persisted.
3. Move uploads to object storage; keep magic-byte validation and randomized filenames. Update `normalizePropertyImages`/media handling to use returned URLs.
4. Put presence, user logs, and audit writes into the shared store. Preserve the 15-day user-log and 30-day audit retention.
5. Set the **same** `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SITE_URL`, `IP_TRUST_MODE`, `TRUST_PROXY_HOPS`, and `DEPLOYMENT_ID`/`DATA_REGION` on every instance.
6. Put all instances behind one TLS-terminating load balancer. Firewall the origin so only the balancer/proxy can reach port 3000.
7. Protect `/admin` at the edge (VPN, IP allowlist, or SSO proxy). The hidden admin path is not an access control.
8. Use rolling deploys: drain one instance, rebuild, restart, verify, then continue. Keep the previous release for rollback.
9. Schedule encrypted backups of the shared database and object storage, and rehearse a restore.
10. Run `npm run check:privacy` in CI on each build. Add Playwright smoke tests for auth boundaries, responsive layouts, and the compare tray.

### Deployment labels

`DEPLOYMENT_ID` and `DATA_REGION` are descriptive labels shown on `Admin → Deployment`. They help operators confirm which instance they are looking at. They are **not** user location data and must not contain secrets or personal information. If you later need region-specific datasets, that requires an explicit partitioning/key design; it does not exist today.
