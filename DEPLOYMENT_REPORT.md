# RoyalArm Control — Deployment & Verification Report (`DEPLOYMENT_REPORT.md`)

**Date:** 2026-12-27  
**Production Control URL:** `https://sysadmin.royalarm.uk/`  
**Cloudflare Worker:** `royalarminfo` (Account ID `e1988cc103c310c31d478edfbf1cf979`, Zone `royalarm.uk` `cafb356b9cc3d88429668f24950cde0d`)  
**Database Host (cPanel MariaDB):** `https://db.royalarm.uk/bridge.php` (`2.56.204.8`)

---

## 1. Deployment History & Git Status

| Commit | Summary | Status |
|---|---|---|
| `af32ff8` | Initial installable `sysadmin.royalarm.uk` Control App, ecosystem controls, push broadcast | Deployed & verified |
| `bf2a58a` | Fixed `gen.royalarm.uk` PBKDF2 `v3:10000` for Cloudflare Workers; added 2-step username + TOTP login flow | Deployed & verified (`52c3ba9e`, 100%) |
| `62a50a6` | Full RoyalArm Control v2 reconstruction: 21 `/api/v1/*` routes, 4-role RBAC, revocable sessions, dynamic app registry, 37-section Dark/Light HY/EN/RU UI, 10-tab AppDetailView, `001_control_v2.sql` + `bridge.php` extensions | **Deployed & verified** (Build `fae9b27a`, Deployment `c5b426ab`, Version `62bba530`, 100%) |

> **Untouched local files preserved:** `.vercelignore` (pre-existing local deletion) and untracked helper scripts (`AutoSync.cmd`, `Update.cjs`, `Update.cmd`) were intentionally excluded from Git staging and left untouched.

---

## 2. Manual cPanel Action Required (Database Bridge & Migration)

Because cPanel (`server4`, `2.56.204.8`) cannot be modified directly from this workstation, the updated `database/mysql/bridge.php` and additive migration `database/mysql/migrations/001_control_v2.sql` must be uploaded once to `db.royalarm.uk`.

Until uploaded, RoyalArm Control v2 continues to operate safely in graceful-degradation mode using existing tables and built-in registry defaults.

### Step 1 — Upload updated `bridge.php`
Copy the updated local file `database/mysql/bridge.php` to:
`/home/mdvovqwqjkwglcdq/db.royalarm.uk/bridge.php`

### Step 2 — Verify syntax and run additive Control v2 migration via cPanel Terminal
```bash
php -l ~/db.royalarm.uk/bridge.php
TOKEN=$(php -r '$c = require "/home/mdvovqwqjkwglcdq/royalarm-db-config.php"; echo $c["api_token"] ?? "";')
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"action":"db.migrate_control_v2"}' https://db.royalarm.uk/bridge.php; echo
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"action":"db.health"}' https://db.royalarm.uk/bridge.php; echo
```

*(Alternatively, after uploading `bridge.php`, open `https://sysadmin.royalarm.uk` → **Infrastructure → Databases** and click **Run Control v2 Migration**.)*

---

## 3. Cloudflare Secrets Configuration Status

### Currently Configured (Active on `royalarminfo`)
- `MAIN_DB_API_URL`
- `MAIN_DB_API_TOKEN`
- `ROYALARM_IT_ADMIN_PASSWORD`
- `ROYALARM_IT_SESSION_SECRET`

### Optional Secrets Not Yet Configured (Add in Cloudflare Workers → Settings → Variables and Secrets)
| Secret Name | Purpose | Current Behavior When Unset |
|---|---|---|
| `ROYALARM_IT_ADMIN_TOTP_SECRET` | Enables mandatory Step-2 TOTP 2FA on login | Security panel accurately shows `2FA OFF` |
| `ROYALARM_IT_ADMIN_USERNAME` | Enforces exact admin login username (default: `admin`) | Accepts `admin` or omits strict single username check |
| `ROYALARM_IT_ADMIN_USERS` | JSON array of additional multi-role accounts (`super_admin`, `admin`, `operator`, `viewer`) | Single primary `super_admin` account active |
| `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` | Enables live Cloudflare Worker deployment list, rollback, and DNS view inside UI | Deployments tab shows GitHub commits and marks Cloudflare Deploy API `Not Connected` |
| `GITHUB_TOKEN` | Raises GitHub API rate limit (5000/h) and includes private repos | Public `RoyalArm001` repos & commits work unauthenticated (60/h limit) |
| `GITHUB_WEBHOOK_SECRET` | Enables HMAC-SHA256 verification on `POST /api/v1/webhooks/github` | Endpoint fails closed with HTTP `503` |
| `ROYALARM_IT_REDIS_REST_URL` + `ROYALARM_IT_REDIS_REST_TOKEN` | Upstash Redis distributed rate limiting & cache | Uses in-memory L1 cache; UI shows Redis `Not Connected` |
| `RESEND_API_KEY` or `SMTP_HOST` | Outbound email alerts & notifications | Communication → Email Service shows `Not Connected` |

---

## 4. Honest Scope & External-Dependency Limitations

In accordance with the **Zero Fake Data** policy, the following items are intentionally reported as `Unavailable` or `Not Connected` rather than simulated:

1. **Host OS CPU / Disk / Memory telemetry:** RoyalArmInfo runs on serverless Cloudflare Workers (no persistent OS host or local disk); local `next start` shows Node process RSS/Heap, while Cloudflare Workers edge runtime reports serverless runtime metadata and marks host CPU/disk `Unavailable`.
2. **Daily / Monthly Unique Visitor Analytics:** Cloudflare Zone GraphQL Analytics requires `CLOUDFLARE_API_TOKEN` + Zone Analytics permissions; until connected, visitor count cards explicitly display `Unavailable`.
3. **cPanel Live Migration State:** The 7 new MySQL tables (`control_apps`, `control_admin_sessions`, `control_api_keys`, `control_incidents`, `control_security_events`, `control_user_links`, `control_backups`) are created as soon as Step 2 in Section 2 is executed on cPanel.
4. **Separate External Repositories (`smarttech-pm`, `AMEnglishapp`, etc.):** They are discovered and listed in the GitHub/Infrastructure views, and external subdomains (`immich.royalarm.uk`, `smartcloud.royalarm.uk`) are included in the app registry for health probing, without modifying code in unrelated external repositories.
5. **KinoArm User Store Mode:** KinoArm currently operates with its existing storage mode; when connected to MySQL, users surface automatically in `All Users` and `KinoArm → Users`.

---

## 5. Production Verification Checklist

- [x] Pre-reconstruction backup created at `backups/sysadmin-pre-reconstruction-20261227/`
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm test` — 18/18 passed
- [x] `npm audit --omit=dev` — 0 vulnerabilities
- [x] `npm run build` — 248/248 static pages + all 21 `/api/v1/*` routes compiled
- [x] `node scripts/check-tunnel.mjs` — 130/130 routing checks passed
- [x] Playwright E2E + API Security (`verify_control_v2.py`) — 24/24 unauth `401`, RBAC `viewer` `200`/`403`/`403`, CSRF `403`, OpenAPI `3.1.0` `200`, Dark/Light/Palette/AppDetail/Mobile `0` errors & `0` overflow
- [x] Git commit & `git push origin main` — commit **`62a50a6`** (`46 files changed`)
- [x] Cloudflare Worker build & 100% live deployment verification — Build `fae9b27a-9fc1-4785-8770-43fed5c09ca2` (`success`, `3m 24s`), Deployment `c5b426ab-9ce8-4f36-99ce-f32f8765f57e` (`version_id: 62bba530-2c60-4740-9457-4f08b6806a30`, `100%` production traffic)
- [x] Live production HTTP checks verified:
  - `GET https://sysadmin.royalarm.uk/` → **`200`** (`v2=True`, `X-Robots-Tag: noindex, nofollow, noarchive`, `X-Frame-Options: DENY`, `Cache-Control: no-store, private`, `Referrer-Policy: no-referrer`)
  - `GET https://sysadmin.royalarm.uk/manifest.webmanifest` → **`200`**
  - `GET https://sysadmin.royalarm.uk/robots.txt` → **`200`**
  - `GET https://sysadmin.royalarm.uk/api/v1/{dashboard,apps,backups,security,openapi}` → **`401`** (with strict `noindex` / `DENY` / `no-store` headers)
  - `POST https://sysadmin.royalarm.uk/api/v1/webhooks/github` → **`503`** (fail-closed without `GITHUB_WEBHOOK_SECRET`)
  - `GET https://www.royalarm.uk/api/ecosystem-status` → **`200`**
  - `GET https://gen.royalarm.uk/` → **`200`**
