# RoyalArm Ecosystem — Security Hardening Summary (`SECURITY_HARDENING.md`)

**Date:** 2026-12-27

---

## 1. Cloudflare Edge & DDoS Hardening (Applied Live on `royalarm.uk`)
All changes verified via Cloudflare API on Zone `cafb356b9cc3d88429668f24950cde0d`:
- **`always_use_https`:** `off` → **`on`**
- **`min_tls_version`:** `1.0` → **`1.2`** (TLS 1.3 remains `on`, HTTP/3 `on`)
- **HSTS (`security_header`):** `max_age: 31536000` (1 year), **`include_subdomains: true`**, `nosniff: true`
- **Bot Fight Mode (`bot_management`):** `enable_js: true`, **`fight_mode: true`**
- **Custom WAF Ruleset (`b3c6948db72f4c20a8b0b2a94db0c363`, 4/5 Free rules active):**
  1. Preserved: `smartcloud.royalarm.uk` AM-only block
  2. Preserved: `immich.royalarm.uk` AM-only managed challenge
  3. **Added:** Block sensitive dotfiles & scanner probes (`/.env`, `/.git`, `/wp-login.php`, `/xmlrpc.php`, `/phpmyadmin`, `/.htaccess`, `/wp-admin`)
  4. **Added:** Managed challenge on obvious traversal & SQLi probes (`../`, `%2e%2e`, `union select`, `/etc/passwd`) excluding `ai.royalarm.uk` search queries
- **Managed Rulesets Active:** Cloudflare Managed Free Ruleset (`http_request_firewall_managed`), Cloudflare DDoS L7 Ruleset (`ddos_l7`), Cloudflare Normalization Ruleset (`http_request_sanitize`).

> **Note on Cloudflare Free Plan Limits:** Enterprise Bot Management, Advanced Rate Limiting rules beyond Free tier quotas, and Cloudflare Access Zero Trust policies are not claimed as active.

---

## 2. Application Security Controls Implemented (`lib/security.ts`, `next.config.mjs`, `proxy.js`)
- **Signed Session Cryptography:** Replaced unsigned HayLingo base64 tokens with HMAC-SHA256 signed, expiring `v2.<userId>.<sid>.<exp>.<sig>` tokens verified with `crypto.timingSafeEqual`, delivered in `HttpOnly; Secure; SameSite=Lax` cookies (`haylingo_session`).
- **Workers-Safe Password Hashing:** Standardized HayLingo (`features/armeng/lib/mongodb.ts`), KinoArm (`lib/kino/auth.ts`), and GEN (`lib/gen-auth.ts`) to `v3:10000:<sha512-hex>` with a 128-byte max password length guard (prevents CPU DoS and Cloudflare Workers 100k PBKDF2 rejection).
- **CSRF Origin Protection (`verifySameOriginMutation`):** Enforced across `/api/v1/*`, `/api/admin/{cache,controls,push,users}`, `/api/requests`, `/api/specialist-applications`, `/api/push`, `/api/armeng/**`, and `/api/kino/auth/*`.
- **Prototype Pollution & Payload Size Caps (`readBoundedJson`, `sanitizeNoProto`):** Recursively strips `__proto__`, `constructor`, `prototype` and rejects oversized JSON bodies (`8KB`–`512KB` depending on endpoint); `database/mysql/bridge.php` enforces a hard `2MB` cap (`HTTP 413`).
- **Push SSRF Defense (`isAllowedPushEndpoint`):** `POST /api/push` validates schema, enforces `15/hour/IP` rate limit, and only permits HTTPS endpoints on official Web Push providers (`fcm.googleapis.com`, `web.push.apple.com`, `push.services.mozilla.com`, `notify.windows.com`).
- **IP Extraction & Rate Limiting:** Migrated `app/api/requests/route.js` and `app/api/specialist-applications/route.js` from spoofable `x-forwarded-for` to `getClientIp()` (`cf-connecting-ip` first). Added rate limiting on HayLingo auth/sync/SQLite backup, KinoArm auth, `/api/translate`, `/api/weather`, and `/api/push`.
- **Error Handling & XSS:** Removed `err.message` leaks from API `500` responses (`armeng/*`, `kino/route.ts`). Escaped `<` as `\u003c` in inline JSON-LD `<script>` blocks (`app/armeng/layout.tsx`, `app/it/page.js`, `app/shop/[slug]/page.js`).
- **HTTP Headers (`next.config.mjs`):** Added baseline `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` to `/api/:path*`, plus `Cache-Control: no-store, private` to `/api/armeng/:path*`, `/api/ai/:path*`, `/api/gen/:path*`, `/api/admin/:path*`, `/api/v1/:path*`.

---

## 3. CI/CD Security Pipeline (`.github/workflows/security.yml` & `.github/dependabot.yml`)
- Runs automatically on every push/PR to `main` and weekly on schedule:
  1. `npm audit --omit=dev --audit-level=high` (blocks deployment on High/Critical dependency vulnerabilities)
  2. Static secret scanner across `app/`, `lib/`, `features/`, `database/`, `scripts/`
  3. `npx tsc --noEmit`
  4. `npm test` (23 automated unit & security tests)
  5. `npm run build`
  6. GitHub CodeQL (`javascript-typescript`) static analysis
- Weekly Dependabot PRs configured for `npm` and `github-actions`.
