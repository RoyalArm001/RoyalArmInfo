# HayLingo (`armeng.royalarm.uk`) — Auth, Guest Mode, Curriculum & AI Update (`HAYLINGO_UPDATE.md`)

**Date:** 2026-12-27  
**Subdomain:** `https://armeng.royalarm.uk/`

---

## 1. Full Authentication System & 9 Dedicated Pages
All 9 dedicated pages were built under `app/armeng/` and verified via `Host: armeng.royalarm.uk` (`HTTP 200`):
- `/login` (`app/armeng/login/page.tsx`) — Secure email + password sign-in with automatic Guest progress merge.
- `/register` (`app/armeng/register/page.tsx`) — Account registration (8–128 char password, target CEFR A1–C2, optional Guest progress migration checkbox).
- `/forgot-password` (`app/armeng/forgot-password/page.tsx`) — Non-enumerating password reset request (`POST /api/armeng/auth/forgot-password`).
- `/reset-password` (`app/armeng/reset-password/page.tsx`) — One-time SHA-256 token verification, password update, and automatic revocation of all prior sessions.
- `/verify-email` (`app/armeng/verify-email/page.tsx`) — One-time email verification & resend flow.
- `/profile` (`app/armeng/profile/page.tsx`) — Direct route into learner profile & progress.
- `/settings` (`app/armeng/settings/page.tsx`) — Direct route into learner settings & account preferences.
- `/dashboard` (`app/armeng/dashboard/page.tsx`) — Direct route into the learning dashboard.
- `/guest` (`app/armeng/guest/page.tsx`) — Zero-registration Guest Mode entry bypassing onboarding walls, saving progress locally, with one-click migration into a registered account upon sign-up.

### Hardened Backend Auth APIs (`app/api/armeng/auth/`)
- `POST /api/armeng/auth/register` — IP rate limit (`8/h`), HMAC-SHA256 signed v2 session cookie (`HttpOnly; Secure; SameSite=Lax`), `haylingo_profiles` + `haylingo_sessions` persistence, SHA-256 `email_verify` token creation, Guest progress import.
- `POST /api/armeng/auth/login` — IP rate limit (`20/15m`), 5-attempt account lockout (15 min), `suspended` enforcement, session rotation, cloud progress sync.
- `POST /api/armeng/auth/logout` — Revokes active session (or `allDevices: true`) in `haylingo_sessions` and clears cookie.
- `GET / PATCH /api/armeng/auth/me` — Returns authenticated profile/progress summary (or `{ authenticated: false, guest: true }` without exposing any other user's data); supports profile updates and password change with session rotation.
- `POST /api/armeng/auth/forgot-password`, `reset-password`, `verify-email` — SHA-256 hashed single-use expiring tokens; integrates with Resend when `RESEND_API_KEY` is configured and honestly reports when email dispatch is not yet configured.

---

## 2. CEFR A1–C2 Curriculum, 15 Sections, SM-2 & Adaptive Learning
- **Files:** `features/armeng/data/cefr-expanded.ts`, `lib/haylingo/curriculum.ts`, `app/api/armeng/curriculum/route.ts`, `app/api/v1/haylingo/route.ts`.
- **All 15 Learning Sections Supported:** Vocabulary, Grammar, Listening, Speaking, Reading, Writing, Pronunciation, Translation, Daily Lessons, Conversation Practice, Exam Preparation, Business English, IT English, Technical English, Travel English.
- **SM-2 Spaced Repetition (`computeSm2Review`) & Adaptive Level Engine (`computeAdaptiveLevel`):** Standard ease-factor/interval SM-2 calculation and accuracy-based CEFR level-up / reinforcement recommendations.
- **MySQL-Backed Curriculum Management:** Admins can add, update, bulk-import, and delete CEFR vocabulary (`haylingo_vocabulary`) and lessons (`haylingo_lessons`) directly from `sysadmin.royalarm.uk → HayLingo Management`.

### Honest Verified Curriculum Counts vs Project Targets
In strict compliance with *"Մի ավելացրու կրկնվող, սխալ կամ անորակ նյութեր միայն քանակ ապահովելու համար"*, zero synthetic filler or duplicate words were fabricated. Exact verified counts currently shipped in code:

| CEFR Level | Verified Words (Code) | Target Words (Project Goal) | Verified Lessons (Code) | Target Lessons (Project Goal) |
|---|---:|---:|---:|---:|
| **A1** | 42 | 1,000 | 30 | 100 |
| **A2** | 47 | 1,500 | 12 | 150 |
| **B1** | 65 | 2,000 | 9 | 200 |
| **B2** | 50 | 2,500 | 3 | 250 |
| **C1** | 31 | 3,000 | 1 | 300 |
| **C2** | 16 | 5,000 | 1 | 400 |
| **Total** | **251** | **15,000** | **56** | **1,400** |

*Every newly added CEFR entry in `cefr-expanded.ts` (41 entries spanning A1–C2 and all 15 sections) includes verified English, Armenian, Russian, Armenian phonetic pronunciation, IPA transcription, trilingual examples, and browser Web Speech pronunciation. Additional batches can be imported cleanly into MySQL via `POST /api/v1/haylingo` (`upsert_vocab`) without editing source code.*

---

## 3. Claude AI Teacher Integration
- **Files:** `app/api/armeng/ai-teacher/route.ts`, `features/armeng/components/ClaudeTeacherPanel.tsx`, `features/armeng/components/TeacherView.tsx`.
- **7 Tutor Modes:** Free Tutor, Grammar Explanation in Armenian, Sentence Correction, Conversation Dialogue, Custom CEFR Lesson, Quiz Generator, CEFR Level Check.
- **Separate Guest vs Registered Quotas:** Default 5 requests/day for Guest vs 40 requests/day for Registered users (configurable in `sysadmin.royalarm.uk → AI Management`).
- **Graceful Degradation:** Preserves the built-in offline/rule-based curriculum teacher alongside Claude AI; if `ANTHROPIC_API_KEY` is unset or the Emergency AI Disable Switch is ON, HayLingo remains 100% functional.
