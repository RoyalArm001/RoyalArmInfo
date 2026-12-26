# RoyalArm Ecosystem — Full Security Audit (`SECURITY_AUDIT.md`)

**Date:** 2026-12-27  
**Scope:** `RoyalArm001/RoyalArmInfo` (all 73 → 81 API routes, Next.js 16.5.3 App Router, `proxy.js`, `next.config.mjs`, `lib/*`, `features/*`, `database/mysql/*`, `public/gen/*`), Cloudflare Zone `royalarm.uk` (`cafb356b9cc3d88429668f24950cde0d`), Cloudflare Worker `royalarminfo`, and Git commit history (`git log --all`).  
**Standards:** OWASP Top 10 (2021), OWASP ASVS v4.0, CWE.  
**Pre-hardening Rollback Backup:** `backups/hardening-20261227/` (local untracked snapshot).

---

## 1. Audited Ecosystem Surface
- **10 Core Worker Domains:** `royalarm.uk`, `www.royalarm.uk`, `ai.royalarm.uk` (+ `/translate`), `shop.royalarm.uk`, `it.royalarm.uk`, `armeng.royalarm.uk`, `kinoarm.royalarm.uk`, `film.royalarm.uk`, `gen.royalarm.uk`, `sysadmin.royalarm.uk`.
- **Additional Discovered Subdomains & Services:** `db.royalarm.uk` (`2.56.204.8`, cPanel MariaDB 10.11 + PHP PDO bridge), `immich.royalarm.uk` (Cloudflare Tunnel, AM-only WAF rule), `smartcloud.royalarm.uk` (Cloudflare Tunnel, AM-only WAF rule).
- **Discovered GitHub Repositories (`RoyalArm001`):** 19 public repositories (`RoyalArmInfo`, `AMEnglishapp`, `RoyalArmGN`, `smarttech-pm`, `smarttech`, `patchpanel`, `Smart-Vehicle-Access`, `AiBotBayBit`, `menurio`, `sershoney`, `jermuktravel`, `jermuk-platform`, `blogger-pwa`, `primevent`, etc.). Only `RoyalArmInfo` exists in this local workspace and was modified.

---

## 2. Git History & Dependency Audit
- **Git Secret Scan (`git log --all`):** **CLEAN (0 matches)** for Anthropic (`sk-ant-`), GitHub (`ghp_`, `github_pat_`), Google (`AIzaSy`), OpenAI (`sk-proj-`), AWS (`AKIA`), and PEM private keys.
- **Static Source Scan (`app/`, `lib/`, `features/`, `database/`, `scripts/`):**
  - `eval()` / `new Function()`: **0 occurrences**
  - `Access-Control-Allow-Origin: *`: **0 occurrences**
  - Hardcoded admin passwords/tokens: **0 occurrences**
  - `database/mysql/bridge.php`: all runtime SQL statements use PDO prepared statements (`ATTR_EMULATE_PREPARES => false`); only static hardcoded DDL strings inside `db.migrate_*` use `$pdo->exec()`.
  - `public/gen/assets/js/*.js`: 24 `.innerHTML` assignments audited — all user-provided strings pass through `escapeHtml()` or render static template markup.
- **Dependency Audit (`npm audit --omit=dev --audit-level=high`):** **0 vulnerabilities** across 308 production packages (including newly installed `@anthropic-ai/sdk`).

---

## 3. OWASP Top 10 / ASVS Summary Matrix

| Category | Pre-Audit Status | Post-Hardening Status |
|---|---|---|
| A01 Broken Access Control / IDOR / CSRF | **Critical** (unsigned HayLingo tokens; missing CSRF Origin checks on legacy admin/request mutations) | **Remediated** (HMAC-SHA256 v2 signed tokens, RBAC, CSRF `verifySameOriginMutation` on all mutations) |
| A02 Cryptographic Failures | **High** (Cloudflare `min_tls_version: 1.0`, `always_use_https: off`, KinoArm PBKDF2 210k Workers crash) | **Remediated** (TLS 1.2+, Always Use HTTPS, 1-yr HSTS `includeSubDomains`, Workers-safe `v3:10000` PBKDF2 + 128B cap) |
| A03 Injection (SQLi, XSS, Prompt Injection) | **Medium** (unescaped `<` in 3 JSON-LD blocks; no AI prompt-injection filter) | **Remediated** (`\u003c` JSON-LD escaping, `detectPromptInjection` + `sanitizePromptInput`, Cloudflare WAF rules) |
| A05 Security Misconfiguration | **High** (unbounded SQLite/JSON payloads, `err.message` leaks, missing CI/CD security gate) | **Remediated** (`readBoundedJson`, `bridge.php` 2MB cap, generic error responses, `.github/workflows/security.yml`) |
| A07 Identification & Auth Failures | **High** (no HayLingo rate limit/lockout/revocation/email verify/password reset, `localStorage`-only token) | **Remediated** (HttpOnly/Secure/SameSite cookies, session revocation, 5-attempt lockout, one-time SHA-256 tokens) |
| A10 SSRF | **High** (`POST /api/push` accepted unvalidated arbitrary endpoint URLs) | **Remediated** (`isAllowedPushEndpoint` allowlisting official Web Push hosts over HTTPS only) |

---

## 4. Open External Items (Honest Status)
1. **`ROYALARM_IT_ADMIN_TOTP_SECRET` not yet set in Cloudflare Secrets:** 2-step TOTP backend & UI are implemented and verified locally, but Cloudflare Production currently has only 4 secrets (`MAIN_DB_API_TOKEN`, `MAIN_DB_API_URL`, `ROYALARM_IT_ADMIN_PASSWORD`, `ROYALARM_IT_SESSION_SECRET`). Adding `ROYALARM_IT_ADMIN_TOTP_SECRET` enforces mandatory 2FA in production.
2. **`db.royalarm.uk` DNS-Only (`2.56.204.8`):** `db.royalarm.uk` remains `proxied: false` because it hosts cPanel shared MySQL/PHP bridge and avoids Cloudflare Worker-to-same-zone proxy recursion quirks. `bridge.php` enforces a 64-char Bearer token (`hash_equals`), POST-only, 2MB payload cap, and strict action allowlisting.
3. **cPanel `bridge.php` upload & Migration 001/002:** Must be uploaded/executed on cPanel (`server4`) using the commands in `DATABASE_MIGRATION.md`.
