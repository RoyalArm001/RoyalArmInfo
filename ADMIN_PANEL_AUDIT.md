# RoyalArm Control — Full System Reconstruction Audit (`ADMIN_PANEL_AUDIT.md`)

**Date:** 2026-12-27  
**Platform:** `https://sysadmin.royalarm.uk` (RoyalArm Control v2.0)  
**Repository:** `RoyalArm001/RoyalArmInfo` (Next.js `16.5.3` webpack, React `19.1.0`, TypeScript `7.0.2`, Cloudflare Workers + cPanel MySQL Bridge)  
**Pre-reconstruction backup:** `backups/sysadmin-pre-reconstruction-20261227/` (local untracked snapshot of previous `app/admin/*`, `app/api/admin/*`, `lib/admin-*`, `lib/ecosystem-controls.ts`, and `database/mysql/{bridge.php,schema.sql}`)

---

## 1. Discovered Issues (Pre-Reconstruction Audit)

### Architecture & Ecosystem Discovery
1. **Hardcoded static app list:** The previous admin panel (`app/admin/page.js`) only knew about a fixed list of apps from `lib/ecosystem.ts` and could not add, edit, or delete managed apps without editing code.
2. **Undiscovered live services in DNS & GitHub:**
   - Auditing Cloudflare DNS (`royalarm.uk`) discovered two additional active tunnel subdomains (`immich.royalarm.uk` and `smartcloud.royalarm.uk`) plus `db.royalarm.uk` (`2.56.204.8`) and `sysadmin.royalarm.uk` alongside the 9 core apps (`www`, `ai`, `ai/translate`, `shop`, `it`, `armeng`, `kinoarm`, `film`, `gen`).
   - Auditing GitHub (`RoyalArm001`) discovered 19 public repositories (`RoyalArmInfo`, `AMEnglishapp`, `RoyalArmGN`, `smarttech-pm`, `smarttech`, `patchpanel`, `Smart-Vehicle-Access`, `AiBotBayBit`, `menurio`, `sershoney`, `jermuktravel`, `jermuk-platform`, `blogger-pwa`, `primevent`, etc.).
3. **Missing versioned API contract:** Previously only legacy `/api/admin/*` endpoints existed; there was no versioned `/api/v1/*` API, no OpenAPI specification, no SSE real-time stream, and no HMAC-verified GitHub webhook receiver.
4. **No per-application deep management:** Apps could only be toggled for maintenance or registrations; there was no 10-tab application console (`Overview, Analytics, Users, Database, Content, Settings, Security, API, Logs, Deployments`).

### Security & Reliability Issues Found
5. **Single static role & non-revocable sessions:** `lib/admin-auth.js` issued stateless v1 HMAC cookies with no server-side session ID, no active sessions list, no session revocation, and no RBAC (`super_admin`, `admin`, `operator`, `viewer`).
6. **No CSRF Origin enforcement on admin mutations:** State-changing admin endpoints lacked explicit `Origin`/`Referer` verification against same-origin hosts.
7. **No scoped automation API keys:** External automation/scripts had no scoped, revocable bearer tokens (`ractl_*`) with SHA-256 hash storage.
8. **GEN registration HTTP 500 on Cloudflare Workers (fixed in `bf2a58a`):** `PBKDF2_ITERS = 210_000` exceeded Cloudflare Workers' hard `100,000` iteration cap (`workerd` WebCrypto limit). Lowered to `v3:10000` (`6.4ms`), matching HayLingo, while preserving verification for legacy hashes.
9. **2-step Login + TOTP UI gap (fixed in `bf2a58a` & upgraded in v2):** Previously login was a single password box without a dedicated username field or step-2 TOTP challenge workflow.
10. **`.gitignore` unanchored directory rules (caught before commit):** Lines `apps/` and `backups/` in `.gitignore` were unanchored, which silently ignored `app/api/v1/apps/**` (8 route files) and `app/api/v1/backups/route.ts`. Anchoring to `/apps/` and `/backups/` prevented a severe production missing-route outage.
11. **React Rules-of-Hooks crash caught in Playwright E2E:** During local E2E testing, a `useMemo` (`regBuckets`) in `ControlApp.tsx` ran after the early `if (!authenticated) return (...)` guard, triggering React Error #310 right after login. Moved above the guard and re-verified with 0 page errors.
12. **Unconfigured external integrations:** `CLOUDFLARE_API_TOKEN`, `GITHUB_TOKEN`, `GITHUB_WEBHOOK_SECRET`, `ROYALARM_IT_ADMIN_TOTP_SECRET`, `ROYALARM_IT_ADMIN_USERNAME`, SMTP/Resend, and Upstash Redis are not configured in Cloudflare Workers yet; previously some UI states could appear ambiguous rather than explicitly reporting `Unavailable` / `Not Connected`.

---

## 2. Fixed Issues & Implemented Features

### Enterprise UI/UX Reconstruction (`features/control/`, `app/admin/`)
- **Design System:** Clean dark & light enterprise dashboard (`admin.module.css`) modeled on Cloudflare/Vercel/Grafana/Proxmox/GitHub/UniFi density, crisp Armenian/Latin/Cyrillic typography, minimal borders, zero loud gradients, and zero wasted whitespace.
- **Multilingual Support (`features/control/i18n.ts`):** Full `HY` / `EN` / `RU` switcher persisted in `localStorage`.
- **Collapsible 8-Group Sidebar (37 sections):**
  1. `Overview`: Dashboard, Global Analytics, System Health, Live Activity
  2. `Applications`: All Applications, Application Management, Domains & DNS, Deployments, API Management, Maintenance Mode
  3. `Users`: All Users, Active Sessions, Roles & Permissions, Blocked Users, Registration Analytics
  4. `Infrastructure`: Servers, Databases, Storage, Redis & Cache, Background Jobs, Network Monitoring
  5. `Security`: Security Dashboard, Access Logs, Blocked IPs / Rate Limits, 2FA Settings, API Keys, SSL Certificates
  6. `Monitoring & Logs`: Error Logs, System Logs, API Logs, Database Logs, Audit Logs
  7. `Communication`: Notifications, Push Campaigns, Email Service, Webhooks
  8. `Settings`: General Settings, Ecosystem Config, Backup & Restore, Feature Flags, System Updates
- **Productivity & Real-Time Features:**
  - `Ctrl+K` Command Palette (`CommandPalette.tsx`) searching sections, all registered apps, and quick actions.
  - Full-screen Monitoring Mode toggle.
  - Reusable `DataTable` component (`DataTable.tsx`) with live search, column sorting, pagination, and one-click CSV export.
  - Pure SVG `LatencyLineChart` and `BarSeriesChart` (`Charts.tsx`) with zero heavy third-party chart dependencies.
  - Real-time Server-Sent Events (`GET /api/v1/stream`) indicator (`SSE Live`) with automatic heartbeat and safe fallback.
  - 10-tab per-app management console (`AppDetailView.tsx`): `Overview`, `Analytics`, `Users`, `Database`, `Content`, `Settings`, `Security`, `API`, `Logs`, `Deployments`.
- **Zero Fake Data Policy:** Every unavailable metric (disconnected MySQL, 0 search queries in memory, unconfigured Cloudflare Zone visits, unavailable host CPU/disk on serverless Workers, unconfigured Redis/Email) explicitly displays `Unavailable` / `Not Connected` (`Անհասանելի է` / `Միացված չէ`) rather than fabricated values or misleading zeros.

### Dynamic Application Registry (`lib/control/registry.ts`)
- Pre-populated with all 9 core RoyalArm apps + 4 auto-discovered infrastructure/ecosystem services (`sysadmin.royalarm.uk`, `db.royalarm.uk`, `immich.royalarm.uk`, `smartcloud.royalarm.uk`) = **13 applications** out of the box.
- Full CRUD (`POST /api/v1/apps`, `PATCH /api/v1/apps/:id`, `DELETE /api/v1/apps/:id`) persisted in MySQL `control_apps` without modifying application code.
- Enforces SSRF protection (`isSafePublicUrl`) on all custom app URLs and health probe URLs.

### Security, RBAC & Auth (`lib/admin-auth.js`, `lib/control/rbac.ts`)
- **4-Role RBAC Matrix:** `super_admin` > `admin` > `operator` > `viewer` with scoped permissions (`read`, `apps:write`, `users:write`, `security:write`, `sessions:write`, `databases:write`, `settings:write`, `backups:write`, `notifications:write`).
- **2-Step Authentication:** Step 1 verifies Username + Password (supporting both single-admin `ROYALARM_IT_ADMIN_PASSWORD` and multi-role JSON `ROYALARM_IT_ADMIN_USERS`), issuing a short-lived 5-minute HMAC challenge token when TOTP is enabled; Step 2 verifies RFC 6238 TOTP code.
- **Revocable Sessions (`v2.<sid>.<actorB64>.<role>.<exp>.<sig>`):** Sessions are persisted in `control_admin_sessions` (with graceful backward-compatible fallback when MySQL bridge migration is pending) and revocable individually from `Active Sessions` or `DELETE /api/v1/sessions`.
- **Scoped API Keys (`ractl_*`):** Generated with CSPRNG, shown once at creation, stored only as SHA-256 hash + prefix in `control_api_keys`, revocable at any time.
- **CSRF Origin Guard:** All `POST`/`PUT`/`PATCH`/`DELETE` requests using cookie auth must match the request host (`Origin` or `Referer`); cross-origin requests receive `403`.
- **Strict Response Headers (`proxy.js`, `next.config.mjs`):** All `/admin`, `/api/admin/*`, and `/api/v1/*` endpoints return `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store, private`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.

---

## 3. Modified & Created Files

### Modified Files
- `.gitignore` — Anchored `/apps/` and `/backups/` so `app/api/v1/apps/**` and `app/api/v1/backups/route.ts` are tracked in Git.
- `proxy.js` — Extended strict `noindex`/`no-store`/`X-Frame-Options: DENY`/`Referrer-Policy: no-referrer` headers to `/api/v1/*`.
- `next.config.mjs` — Added `/api/v1/:path*` strict no-index/no-cache/no-frame headers.
- `lib/admin-auth.js` — Upgraded to v2 revocable role-aware sessions, multi-user `ROYALARM_IT_ADMIN_USERS` support, and role-preserving TOTP challenges.
- `app/api/admin/login/route.js` — Persists sessions in `control_admin_sessions`, logs failed/successful logins to `control_security_events`, supports multi-role accounts.
- `app/api/admin/logout/route.js` — Revokes active session ID in `control_admin_sessions` and clears cookie.
- `app/admin/page.js` — Replaced legacy monolithic component with clean wrapper mounting `ControlApp`.
- `app/admin/admin.module.css` — Complete Dark & Light enterprise UI stylesheet.
- `database/mysql/schema.sql` — Appended the 7 additive Control v2 tables (`CREATE TABLE IF NOT EXISTS`).
- `database/mysql/bridge.php` — Extended with Control v2 actions (`db.migrate_control_v2`, `db.health`, `control.apps.*`, `control.sessions.*`, `control.api_keys.*`, `control.incidents.*`, `control.security_events.*`, `control.user_links.*`, `control.backups.*`, `admin.set_genealogy_role`, `admin.reset_user_password`, `admin.rate_limits.*`, paginated `admin.audit_list`, expanded `admin.stats`).

### Created Files
- `database/mysql/migrations/001_control_v2.sql` — Standalone additive SQL migration for the 7 Control v2 tables.
- `lib/control/rbac.ts` — RBAC roles, permission matrix, cookie/API-key auth middleware, CSRF Origin verification, IP extraction.
- `lib/control/registry.ts` — Dynamic application registry merging 13 built-in/discovered apps with MySQL `control_apps` and SSRF URL validation.
- `lib/control/monitoring.ts` — Parallel HTTP/API/TLS health probes, range telemetry (`24h`/`7d`/`30d`), latency & uptime calculations.
- `lib/control/github.ts` — GitHub org repositories & commits reader + constant-time HMAC-SHA256 webhook verifier.
- `lib/control/openapi.ts` — OpenAPI 3.1.0 specification generator for `/api/v1/*`.
- `features/control/i18n.ts` — HY/EN/RU dictionary and 8-group / 37-section sidebar definitions.
- `features/control/ControlApp.tsx` — Main RoyalArm Control v2 client application.
- `features/control/components/AppDetailView.tsx` — 10-tab per-application management interface.
- `features/control/components/Charts.tsx` — Pure SVG `LatencyLineChart` and `BarSeriesChart`.
- `features/control/components/DataTable.tsx` — Reusable searchable, sortable, paginated table with CSV export.
- `features/control/components/CommandPalette.tsx` — Keyboard-driven `Ctrl+K` palette.
- `app/api/v1/` (21 route handlers — listed in Section 4).
- `tests/control.test.mjs` — Automated unit tests for HMAC verification, OpenAPI 3.1 spec, SSRF validation, and SQL/bridge schema alignment.

---

## 4. Versioned API Endpoints (`/api/v1/*`)

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/v1/dashboard` | `GET` | Global metrics, range telemetry (`24h`/`7d`/`30d`), GitHub commits, recent audit |
| `/api/v1/apps` | `GET`, `POST` | List merged registry (built-in + custom); register new custom app |
| `/api/v1/apps/[id]` | `GET`, `PATCH`, `DELETE` | Get/update/delete app registration, maintenance, flags, config |
| `/api/v1/apps/[id]/health` | `GET`, `POST` | Live HTTP/API/TLS probe (`POST` persists sample to `control_incidents`) |
| `/api/v1/apps/[id]/users` | `GET`, `PATCH` | App-scoped users (`gen`, `armeng`, `kinoarm`), suspend/role/password reset |
| `/api/v1/apps/[id]/settings` | `GET`, `PUT` | Per-app maintenance, registrations, feature flags, config, cache clear |
| `/api/v1/apps/[id]/analytics` | `GET` | Range latency series, uptime, errors, and app registration/data counts |
| `/api/v1/apps/[id]/logs` | `GET` | Per-app audit logs and probe incident records |
| `/api/v1/apps/[id]/deployments` | `GET`, `POST` | GitHub commits + Cloudflare Worker versions/deployments + rollback (`POST`) |
| `/api/v1/users` | `GET`, `POST`, `PATCH`, `DELETE` | Cross-app user directory, actions, explicit cross-app identity links |
| `/api/v1/sessions` | `GET`, `DELETE` | List and revoke active Control admin sessions |
| `/api/v1/security` | `GET`, `POST`, `DELETE` | Security posture, RBAC roles, security events, rate limits, scoped `ractl_` API keys |
| `/api/v1/databases` | `GET`, `POST` | MySQL health, table sizes, Redis status, L1 cache clear, `migrate_control_v2` |
| `/api/v1/servers` | `GET` | Runtime stats (Node/Workers), Cloudflare DNS/Worker telemetry, GitHub org repos |
| `/api/v1/notifications` | `GET`, `POST` | Push subscriptions, broadcast push notifications, email/webhook integration status |
| `/api/v1/backups` | `GET`, `POST` | Backup metadata history and safe JSON metadata snapshot download (never exports secrets) |
| `/api/v1/audit` | `GET` | Paginated, searchable admin audit logs + JSON/CSV export |
| `/api/v1/settings` | `GET`, `PUT` | Global ecosystem settings, feature flags, maintenance switches |
| `/api/v1/stream` | `GET` | Server-Sent Events (`text/event-stream`) live telemetry stream |
| `/api/v1/openapi` | `GET` | OpenAPI `3.1.0` JSON specification (authenticated) |
| `/api/v1/webhooks/github` | `POST` | HMAC-SHA256 verified GitHub webhook receiver (`503` when secret unset, `401` on invalid signature) |

---

## 5. Database Migration (`001_control_v2.sql`)

Additive-only MySQL/MariaDB migration (all existing tables and data untouched):
1. `control_apps` — Dynamic application registry (`id`, `name`, `domain`, `url`, `health_url`, `category`, `repo`, `enabled`, `maintenance`, `registrations_open`, `feature_flags_json`, `config_json`).
2. `control_admin_sessions` — Revocable admin sessions (`sid`, `actor`, `role`, `ip`, `user_agent`, `created_at`, `last_seen_at`, `expires_at`, `revoked_at`).
3. `control_api_keys` — Scoped automation keys (`id`, `name`, `key_prefix`, `key_hash`, `role`, `scopes_json`, `created_by`, `expires_at`, `revoked_at`).
4. `control_incidents` — Health probe telemetry & incidents (auto-capped at 10,000 rows in `bridge.php`).
5. `control_security_events` — Login failures, 2FA events, CSRF/API rejections, webhook deliveries.
6. `control_user_links` — Explicit admin-created cross-app identity links (no automatic merging by email).
7. `control_backups` — Metadata history for exported ecosystem snapshots.

---

## 6. Security & Performance Verification Results

| Check | Command / Tool | Result |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | **PASS** (0 errors) |
| Unit tests | `npm test` (`tests/*.test.mjs`) | **PASS** (`18/18`, including 4 new Control v2 tests) |
| Dependency audit | `npm audit --omit=dev` | **PASS** (`0` vulnerabilities) |
| Production build | `npm run build` (`next build --webpack`) | **PASS** (`248/248` static pages, all 21 `/api/v1/*` dynamic routes) |
| Subdomain & tunnel routing | `node scripts/check-tunnel.mjs` | **PASS** (`130/130` checks across all subdomains including `sysadmin` and `gen`) |
| Unauthenticated API guard | `verify_control_v2.py` | **PASS** (`24/24` `/api/v1/*` endpoints returned `401`) |
| GitHub Webhook safety | `POST /api/v1/webhooks/github` (no secret) | **PASS** (`503` fail-closed) |
| RBAC enforcement (`viewer`) | `verify_control_v2.py` | **PASS** (`GET /api/v1/dashboard` → `200`, `POST /api/v1/apps` → `403`, `DELETE /api/v1/sessions` → `403`) |
| CSRF Origin enforcement | `verify_control_v2.py` | **PASS** (cross-origin `POST` → `403`, same-origin `POST` → `200`) |
| OpenAPI 3.1 contract | `GET /api/v1/openapi` | **PASS** (`200`, OpenAPI `3.1.0`) |
| Playwright E2E (Desktop 1440×900 & Mobile 390×844) | `verify_control_v2.py` | **PASS** (2-step Login + TOTP, Dark/Light themes, HY/EN switching, `Ctrl+K` Command Palette, 10-tab `AppDetailView`, `0` console/page errors, `0` horizontal overflow on desktop and mobile) |
