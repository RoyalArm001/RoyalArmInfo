# RoyalArm GEN — Legacy Migration, Integration & Full Repair Report

**Date:** 2026-12-27  
**Legacy Reference Repository (Read-Only):** `https://github.com/RoyalArm001/RoyalArmGN` (`HEAD: 1716b22`, 76 files — untouched)  
**Integrated Production Repository:** `https://github.com/RoyalArm001/RoyalArmInfo` (`branch: main`)  
**Production URL:** `https://gen.royalarm.uk/`  
**Rollback Backup Snapshot (Local):** `backups/gen-pre-repair-20261227/` (gitignored)

---

## 1. Executive Summary

Following the earlier migration of `RoyalArmGN` into `RoyalArmInfo`, a full file-by-file comparison (`76` legacy files vs `74` integrated `public/gen` files: `40` identical, `31` changed, `5` missing, `3` new) uncovered **18 concrete functional, visual, PWA, and security defects** across Desktop, Mobile, Backup, Auth, CSS, and API layers.

All 18 issues have been repaired directly inside the integrated `RoyalArmInfo` codebase without rebuilding from scratch, without overwriting existing MySQL user data, without modifying the legacy `RoyalArmGN` repository, and with full preservation of all other RoyalArm ecosystem apps (`www`, `ai`, `shop`, `it`, `kinoarm`, `film`, `armeng`, `sysadmin`).

---

## 2. Legacy Feature Recovery Matrix

| # | Legacy Feature (`RoyalArmGN`) | Pre-Repair Status | Post-Repair Status | Implementation Details |
|---|---|---|---|---|
| 1 | Desktop Interactive SVG Family Tree (`tree.js`, pan/zoom) | PARTIALLY MIGRATED | **WORKING** | Preserved SVG tree + fixed photo-node circle clickability (`pointer-events: all`) and single-row `#controls` toolbar (no overlap with `Claude AI / MCP`). |
| 2 | Add Child / Edit Person / Delete Person (Desktop) | BROKEN | **WORKING** | Fixed `#m-deceased` dropdown (previously ignored on save), added Spouse (`#m-spouse`), parent reassignment selector (`#m-parent-select`) with descendant cycle check, and `parentId`/`fatherId` sync. |
| 3 | Add Parent Above Root (`+ Ծնող`) | MISSING | **WORKING** | Restored `#btn-add-parent` for root nodes in `panel.ui.js` & `person.modal.js`, safely creating an ancestor and re-parenting the previous root. |
| 4 | Photo File Upload & Side Panel Thumbnail | BROKEN | **WORKING** | Added client-side canvas image compression (`FTCompressPhoto`, max 240px JPEG, validates `image/(jpeg\|png\|webp\|gif)`), removed legacy `overrides.css` rule (`#panel-photo { display: none !important }`), and rendered thumbnails via safe DOM APIs (zero `innerHTML`). |
| 5 | Desktop Settings Modal (`#usersModal`, Colors, Prefs, Backup, Help, Author) | MISSING / BROKEN | **WORKING** | Restored `#usersModal`, `#btn-users`, and `settings-ui.js`; migrated `settings-ui.js` from `localStorage` to `sessionStorage` + MySQL sync and unlocked Settings for all authenticated tree owners (not just `role === "admin"`). |
| 6 | Desktop Search Modal | MISSING | **WORKING** | Added `#btn-search` and `#searchModal` (`#d-search-input` / `#d-search-results`) with name, spouse, and note search plus parent disambiguation. |
| 7 | Live Clock (`#title-clock`), Fullscreen, Dark/Light Theme, HY/EN/RU | MISSING | **WORKING** | Restored `title.clock.ui.js`, `#btn-fullscreen`, `#btn-theme`, `#lang-select` (HY/EN/RU), `#btn-stats`, and `#btn-backup` in `public/gen/index.html` and `app.boot.js`. |
| 8 | Mobile Focus Tree (`mobile.html`, `mobile.app.js`) | BROKEN | **WORKING** | Removed duplicate shadowing `getPeople()` (line 616) and `nextId()` (line 624) that broke desktop↔mobile parent sync; fixed upper-arc layout so children never overlap the focus card; fixed `quickDeletePerson` to detach both `fatherId` and `parentId`; fixed `updateInfobar` missing helpers (`yearOf`, `personById`, `isFemale`); removed triple-fired bottom-nav handlers. |
| 9 | Mobile Edit Person, Photo Upload, Spouse & Notes | MISSING | **WORKING** | Added `✎` Edit button on mobile cards, upgraded `#mAddModal` for both Add & Edit with file photo upload/compression, circular `.m-node-avatar` thumbnail on cards, Spouse, Deceased status, and Notes; fixed `.m-node` tap handler so clicking `+ / ✎ / −` never hijacks focus. |
| 10 | Mobile Search Sheet & Drawer (`mobile.app.css`) | BROKEN | **WORKING** | Fixed CSS syntax errors (`#mFocusLines path` missing braces, orphan `padding-right:56px;}` at line 551), raised `.m-sheet` z-index above `.m-bottom`, fixed orphan `</div>` in `mobile.html`, and added Drawer links to `About`, `Contact`, `Help`, `Author`, `Stats`, and Desktop view (`/?desktop=1`). |
| 11 | Mobile Subpages (`mobile-about`, `mobile-author`, `mobile-contact`, `mobile-help`, `mobile-stats`) | PARTIALLY MIGRATED | **WORKING** | Imported and served all 4 missing mobile subpages directly in `proxy.js`; fixed `mobile.stats.js` `isDead(p)` to recognize `deceased === true` and `status === "deceased"`; removed hardcoded personal phone numbers and outdated `localStorage`-only copy. |
| 12 | Backup & Restore Page (`backup.html`, `backup.page.js`) | BROKEN | **WORKING** | Added Download Backup (`.json`) button alongside Restore, wired directly to authenticated `/api/gen/backup` (MySQL), and fixed back/post-restore navigation to return Desktop users to `/` or `/gen/index.html` instead of stranding them on `/gen/mobile.html`. |
| 13 | Cloud Backup API (`legacy api/backup.js` & `functions/api/backup.js`) | INCOMPATIBLE (Shared unauthenticated KV) | **REPLACED SECURELY** | Replaced single global KV key (`FT_BACKUP["latest"]`) with authenticated per-user MySQL endpoint `GET/POST /api/gen/backup` (CSRF + rate limit + strict schema validation). |
| 14 | Automatic Backup (`autobackup.js`) | BROKEN / PRIVACY RISK | **WORKING** | Migrated from shared `localStorage` (`ft_autobackup_*`) to tab-isolated `sessionStorage` + MySQL `FTGenSync.pushNow()`, purging legacy shared `localStorage` backup keys on boot. |
| 15 | Legacy PIN Gate (`gate.html`, `gate/config.js`, `users.json`) | INCOMPATIBLE (Hardcoded PINs & phone) | **REPLACED SECURELY** | Kept PIN gate removed; added `302 /login` redirect for legacy `/gate.html` bookmarks in `proxy.js`; replaced with real per-user MySQL account authentication (`/register`, `/login`). |
| 16 | Password Recovery (`/forgot-password`, `/reset-password`) | MISSING | **WORKING** | Added dedicated `/forgot-password` and `/reset-password` views in `proxy.js`, `features/gen/account.html`, `account.js`, `users.js`, and stateless single-use HMAC-SHA256 API routes (`/api/gen/auth/forgot-password`, `/api/gen/auth/reset-password`) automatically invalidated on password change. |
| 17 | Multilingual Account Auth (`HY / EN / RU`) | MISSING | **WORKING** | Added live `HY / EN / RU` language switcher on `/register`, `/login`, `/forgot-password`, and `/reset-password`. |
| 18 | PWA & Service Worker (`manifest.webmanifest`, `sw.js`) | PARTIALLY MIGRATED (Stale cache) | **WORKING** | Bumped Service Worker to `royalarm-gen-static-v4`, auto-deletes legacy caches (`royalarm-gen-*`, `tohmatsar-*`, `ft-*`), uses network-first for JS/CSS and cache-first only for `/gen/img/`, strictly never caches `/api/`, `/gen/data/`, or HTML; kept `start_url: "/gen/index.html"` inside `scope: "/gen/"`. |

---

## 3. Security, Privacy & Data Integrity Hardening

1. **Eliminated Public Family Data Leak:** `public/gen/data/people.js` and `public/gen/data/branches.js` previously exposed legacy family names publicly without authentication. Both static fallback files are now cleared to empty arrays (`[]`).
2. **Removed Hardcoded Personal Contact Info:** Stripped hardcoded personal phone numbers from `public/gen/mobile-author.html` and `public/gen/mobile-contact.html` (replaced with official `www.royalarm.uk` and `it.royalarm.uk` links). Legacy `RoyalArmGN` secrets (`gate/config.js`, `users.json`) remain completely excluded.
3. **CSRF Origin Enforcement:** Added `verifySameOriginMutation` to all mutating GEN APIs (`/api/gen/tree`, `/api/gen/backup`, `/api/gen/auth/login`, `/api/gen/auth/register`, `/api/gen/auth/forgot-password`, `/api/gen/auth/reset-password`).
4. **Tree Validation & XSS Protection (`lib/gen-tree.ts`):**
   - Deduplicates person IDs and clan codes.
   - Normalizes `parentId` ↔ `fatherId`, `sex` ↔ `gender`, `deceased` ↔ `status`.
   - Detects and breaks self-parenting and multi-node circular parent cycles.
   - Strips `__proto__`, `constructor`, and `prototype` keys (prototype pollution protection).
   - Restricts `photoUrl` strictly to `https://` URLs (≤ 2048 chars) or validated raster `data:image/(jpeg|jpg|png|webp|gif);base64,...` (≤ 240 KB), blocking `data:image/svg+xml` and `javascript:` XSS payloads.
   - Restricts `socialUrl` strictly to `https://` / `http://`.
5. **Cross-User Isolation:** Every tree read/write and backup export/restore is strictly scoped to the verified `HttpOnly` HMAC session cookie (`getGenSessionUserId`). Client-side `users-ui.js` verifies `tree.userId === user.id` and clears `sessionStorage` on account mismatch or logout.
6. **Password Safety:** Capped password verification input length to 128 characters in `lib/gen-auth.ts` (PBKDF2-SHA512 DoS protection). Password reset tokens are single-use HMAC-SHA256 tokens bound to `(userId, currentHashPrefix, exp)` with 1-hour expiry.

---

## 4. Database & API Architecture

No destructive database migrations were required. All repaired features operate seamlessly on the live MySQL tables already deployed on `db.royalarm.uk` (`genealogy_users` and `genealogy_trees`):

- `GET/POST /api/gen/tree` — Authenticated per-user tree load/save via `validateAndNormalizeTree` (`lib/gen-tree.ts`).
- `GET/POST /api/gen/backup` — Authenticated per-user JSON backup export (`royalarm-gen` v1 schema) and validated restore into the owner's MySQL row only.
- `POST /api/gen/auth/register` & `POST /api/gen/auth/login` — Rate-limited, CSRF-protected account authentication.
- `POST /api/gen/auth/forgot-password` & `POST /api/gen/auth/reset-password` — Non-enumerating password reset request and stateless token-verified password update via `admin.reset_user_password`.
- `GET /api/gen/auth/me` & `POST /api/gen/auth/logout` — Session verification and cleanup.
- Existing opt-in read-only MCP endpoints (`/api/gen/mcp`, `/api/gen/mcp/access`) preserved intact.

---

## 5. Verification & Test Evidence

### Automated Checks
- **TypeScript (`npx tsc --noEmit`):** PASS (0 errors)
- **Unit & Security Test Suite (`npm test`):** **27 / 27 PASS**, including:
  - `tests/gen-account.test.mjs` (3/3 PASS)
  - `tests/gen-mcp.test.mjs` (3/3 PASS)
  - `tests/gen-migration.test.mjs` (**NEW**, 4/4 PASS — deduplication, cycle breaking, photo/social XSS blocking, reset token verification/invalidation, public static privacy audit)
  - All other ecosystem test suites (17/17 PASS)
- **Production Build (`npm run build`):** PASS (`next build --webpack`, 246/246 static pages + all dynamic API routes)
- **Ecosystem Tunnel & Host Routing (`node scripts/check-tunnel.mjs`):** **130 / 130 PASS** (all RoyalArm subdomains + forwarded headers verified)

### 13-Step Real Playwright Chromium E2E Lifecycle Test (Isolated Test Data)
Executed against the production Next.js build (`next start`) backed by an isolated local HTTPS mock bridge (zero production database touches):

| Step | Scenario | Result |
|---|---|---|
| 01 | Unauthenticated `/` serves account gate (0 private DOM), `/gate.html` → `302 /login`, public `people.js` clean | **PASS** |
| 02 | Register User A (`gen_alice`), verify `HY / EN / RU` language switcher, initialize owner root | **PASS** |
| 03 | Desktop live clock (`HH:MM`) and all restored toolbar controls visible without overlap | **PASS** |
| 04 | Add Child (`Արամ Սարգսյան`, 1995, spouse `Աննա`, note, social URL) | **PASS** |
| 05 | Add Parent above root (`+ Ծնող`, `Մարտիրոս Սարգսյան`, 1940–2012, RIP) and re-parent root | **PASS** |
| 06 | Edit Person + real PNG file upload → client-side JPEG compression → thumbnail rendered in Side Panel & SVG node | **PASS** |
| 07 | Full browser reload → verify all 3 generations, parent links, photo, spouse, notes persisted | **PASS** |
| 08 | Desktop Search modal, Settings modal (`Colors`/`Backup`), Dark/Light theme toggle, Stats page (`Total 3 / Alive 2 / Dead 1`) | **PASS** |
| 09 | Backup Export (`GET /api/gen/backup`) → delete leaf person → Restore via `/gen/backup.html` → all 3 restored | **PASS** |
| 10 | Forgot Password endpoint responds non-enumeratingly with HTTP 200 | **PASS** |
| 11 | Logout User A → unauthenticated `/api/gen/backup` returns `401` → Register User B → verify strict cross-user isolation → Re-login User A and confirm tree intact | **PASS** |
| 12 | Mobile (`390×844` + Mobile UA): Focus Tree, Add Child + Photo Upload + Avatar Render, Edit, Search sheet, Menu drawer, all 5 mobile subpages (`HTTP 200`) | **PASS** |
| 13 | Zero browser `console.error`, zero uncaught `pageerror`, zero HTTP `5xx` across Desktop & Mobile | **PASS** |

---

## 6. Modified & Created Files

### Created
- `lib/gen-tree.ts`
- `app/api/gen/backup/route.ts`
- `app/api/gen/auth/forgot-password/route.ts`
- `app/api/gen/auth/reset-password/route.ts`
- `tests/gen-migration.test.mjs`
- `GEN_MIGRATION_REPORT.md`

### Modified
- `proxy.js`
- `lib/gen-auth.ts`
- `app/api/gen/tree/route.ts`
- `app/api/gen/auth/login/route.ts`
- `app/api/gen/auth/register/route.ts`
- `features/gen/account.html`
- `public/gen/index.html`
- `public/gen/mobile.html`
- `public/gen/backup.html`
- `public/gen/mobile-about.html`
- `public/gen/mobile-author.html`
- `public/gen/mobile-contact.html`
- `public/gen/mobile-help.html`
- `public/gen/mobile-stats.html`
- `public/gen/manifest.webmanifest`
- `public/gen/sw.js`
- `public/gen/data/people.js`
- `public/gen/data/branches.js`
- `public/gen/assets/css/overrides.css`
- `public/gen/assets/css/mobile.app.css`
- `public/gen/assets/js/account.js`
- `public/gen/assets/js/backup.page.js`
- `public/gen/assets/js/tree.js`
- `public/gen/assets/js/mobile.app.js`
- `public/gen/assets/js/mobile.stats.js`
- `public/gen/assets/js/core/app.boot.js`
- `public/gen/assets/js/core/autobackup.js`
- `public/gen/assets/js/modals/person.modal.js`
- `public/gen/assets/js/modules/settings-ui.js`
- `public/gen/assets/js/modules/users.js`
- `public/gen/assets/js/ui/panel.ui.js`

---

## 7. Deployment Status & Optional Configuration

- **Git Commit (Deployed):** `5e53a91` (`main` → `https://github.com/RoyalArm001/RoyalArmInfo`)
- **Cloudflare Workers Deployment:** `baec76bd-f6dd-4b21-a56a-f74807e7b19e` (Version `3b51e904-38f4-4ae2-9c2b-ea66d6148309`, **100% live** at `2026-12-26T22:48:50Z`)
- **Live Production Verification (`https://gen.royalarm.uk/`):**
  - `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/mobile-{help,author,about,contact}.html`, `/gen/manifest.webmanifest`, `/gen/sw.js` (`v4`) → **`HTTP 200`**
  - `/gate.html` → **`HTTP 302` → `/login`**
  - `/api/gen/auth/me` → **`{"ok":true,"dbConfigured":true,"user":null}`**
  - `/api/gen/backup`, `/api/gen/tree` (unauthenticated) → **`HTTP 401`**
  - `/gen/data/people.js` & `/mobile-author.html` → **0 legacy family names, 0 hardcoded personal phone numbers**
  - Sibling apps (`www.royalarm.uk`, `sysadmin.royalarm.uk`, `armeng.royalarm.uk`) → **`HTTP 200`** (zero regressions)
- **Automatic Password Reset Emails (Optional):** `/api/gen/auth/forgot-password` automatically sends reset links via Resend when `RESEND_API_KEY` (and optional `RESEND_FROM_EMAIL`) is configured in Cloudflare Workers Secrets. Until `RESEND_API_KEY` is added, the UI informs users honestly and administrators can reset passwords directly from `sysadmin.royalarm.uk`.
