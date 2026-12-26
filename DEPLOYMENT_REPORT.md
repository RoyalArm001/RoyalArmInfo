# RoyalArm Ecosystem — Deployment & Verification Report (`DEPLOYMENT_REPORT.md`)

**Date:** 2026-12-27  
**Production Worker:** `royalarminfo` (Cloudflare Account `e1988cc103c310c31d478edfbf1cf979`, Zone `royalarm.uk` `cafb356b9cc3d88429668f24950cde0d`)  
**Control Center:** `https://sysadmin.royalarm.uk/`  
**HayLingo App:** `https://armeng.royalarm.uk/`  
**Database Bridge (cPanel MariaDB):** `https://db.royalarm.uk/bridge.php` (`2.56.204.8`)

---

## 1. Deployment History

| Commit | Summary | Deployment Status |
|---|---|---|
| `af32ff8` | Initial installable `sysadmin.royalarm.uk` Control App | Deployed & verified |
| `bf2a58a` | GEN Workers PBKDF2 `v3:10000` fix + 2-step Login/TOTP flow | Deployed & verified |
| `62a50a6` | Full RoyalArm Control v2 reconstruction (21 `/api/v1/*`, RBAC, dynamic registry, 37-section UI) | Deployed & verified (Build `fae9b27a`, Deployment `c5b426ab`, 100%) |
| `fbc830f` | OWASP/ASVS hardening (signed HayLingo sessions, CSRF, Push SSRF, CI/CD pipeline), HayLingo 9 auth/guest pages + CEFR A1–C2/SM-2, official `@anthropic-ai/sdk` Claude AI Gateway + tool approvals + HayLingo AI Teacher + Control AI/HayLingo panels + 8 reports | **Deployed & verified** (Build `4f386a4b`, Deployment `09daa40a`, Version `e6a645c7`, 100%) |

### Live Production Verification Results (`2026-12-27`)
- `GET http://www.royalarm.uk/` → **`301 → https://www.royalarm.uk/`** (Always Use HTTPS active)
- `GET https://www.royalarm.uk/.env` → **`403`** (Cloudflare Custom WAF dotfile block active)
- `GET https://sysadmin.royalarm.uk/` → **`200`** (`Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Robots-Tag: noindex, nofollow, noarchive`)
- `GET https://sysadmin.royalarm.uk/api/v1/ai` & `/api/v1/haylingo` → **`401`** (strict RBAC auth enforced)
- `GET https://armeng.royalarm.uk/{login,register,guest,dashboard,forgot-password}` → **`200`**
- `GET https://armeng.royalarm.uk/api/armeng/curriculum` → **`200`**
- `GET https://armeng.royalarm.uk/api/armeng/ai-teacher` → **`200`** (`enabled=true`, `configured=false`, `model=claude-haiku-4-5`)
- `GET https://armeng.royalarm.uk/api/armeng/auth/me` → **`200`** (`authenticated=false`, `guest=true`)
- `GET https://ai.royalarm.uk/api/search/ai` → **`200`** (`claude: model=claude-sonnet-4-6, configured=false`)
- `GET https://www.royalarm.uk/api/ecosystem-status` & `https://gen.royalarm.uk/` → **`200`**

---

## 2. Live Cloudflare Edge Security Applied (`royalarm.uk`)
- `always_use_https`: **`on`**
- `min_tls_version`: **`1.2`** (TLS 1.3 `on`, HTTP/3 `on`)
- HSTS: **`max-age=31536000; includeSubDomains; nosniff`**
- Bot Fight Mode: **`enable_js: true, fight_mode: true`**
- Custom WAF Ruleset (`b3c6948db72f4c20a8b0b2a94db0c363`): **4 active rules** (AM-only rules for `smartcloud` & `immich` + dotfile/scanner block + traversal/SQLi probe challenge).

---

## 3. Manual cPanel & Cloudflare Secrets Checklist

### cPanel (`server4`, `2.56.204.8`) — Required Once
1. Upload updated `database/mysql/bridge.php` → `/home/mdvovqwqjkwglcdq/db.royalarm.uk/bridge.php`.
2. Upload `scripts/cpanel-backup.sh` → `/home/mdvovqwqjkwglcdq/scripts/cpanel-backup.sh` and schedule daily cron job.
3. Run `php -l ~/db.royalarm.uk/bridge.php`, `db.migrate_control_v2`, and `db.migrate_v3` (see `DATABASE_MIGRATION.md`).

### Cloudflare Worker Secrets (`royalarminfo`)
- **Currently Active (4):** `MAIN_DB_API_TOKEN`, `MAIN_DB_API_URL`, `ROYALARM_IT_ADMIN_PASSWORD`, `ROYALARM_IT_SESSION_SECRET`.
- **Recommended to Add (Encrypted Secret Type):**
  - `ANTHROPIC_API_KEY` — Activates live Claude AI Gateway, Search AI, Control AI tasks, and HayLingo AI Teacher.
  - `ROYALARM_IT_ADMIN_TOTP_SECRET` — Enforces mandatory 2-step TOTP 2FA on `sysadmin.royalarm.uk`.
  - `ROYALARM_IT_ADMIN_USERNAME` / `ROYALARM_IT_ADMIN_USERS` — Strict username & multi-role (`admin`, `operator`, `viewer`) access.
  - `HAYLINGO_SESSION_SECRET` — Dedicated HMAC signing key for HayLingo cookies (falls back to derived `ROYALARM_IT_SESSION_SECRET` if unset).
  - `RESEND_API_KEY` — Activates outbound email verification & password-reset emails for HayLingo.
  - `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` — Live Worker deployment rollback & DNS inside Control UI.
  - `GITHUB_TOKEN` + `GITHUB_WEBHOOK_SECRET` — Private GitHub repos & HMAC webhook receiver.
  - `ROYALARM_IT_REDIS_REST_URL` + `ROYALARM_IT_REDIS_REST_TOKEN` — Distributed Upstash Redis cache/rate limits.

---

## 4. Untouched Pre-Existing Local Files
`.vercelignore`, `AutoSync.cmd`, `Update.cjs`, and `Update.cmd` were intentionally preserved untouched and excluded from Git commits.
