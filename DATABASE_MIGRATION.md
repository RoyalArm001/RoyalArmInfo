# RoyalArm Database Security, Migrations & Backup Plan (`DATABASE_MIGRATION.md`)

**Date:** 2026-12-27  
**Database Engine:** cPanel MariaDB `10.11.20` (`mdvovqwqjkwglcdq_Database001`) via `https://db.royalarm.uk/bridge.php`

---

## 1. Additive Migrations Summary (Zero Data Loss)
All migrations use `CREATE TABLE IF NOT EXISTS` and never drop or alter existing user tables.

### Migration 001 — Control v2 (`database/mysql/migrations/001_control_v2.sql` → `db.migrate_control_v2`)
7 tables: `control_apps`, `control_admin_sessions`, `control_api_keys`, `control_incidents`, `control_security_events`, `control_user_links`, `control_backups`.

### Migration 002 — Security, HayLingo v2 & Claude AI (`database/mysql/migrations/002_security_haylingo_claude.sql` → `db.migrate_v3`)
9 new indexed tables:
1. `haylingo_profiles` — Display name, `email_verified`, `suspended`, `failed_login_attempts`, `locked_until`, CEFR target level, daily goal.
2. `haylingo_sessions` — Revocable HayLingo sessions (`session_id`, `user_id`, `ip`, `user_agent`, `expires_at`, `revoked_at`).
3. `haylingo_auth_tokens` — SHA-256 hashed single-use tokens (`email_verify`, `password_reset`, expiration, `used_at`).
4. `haylingo_vocabulary` — CEFR A1–C2 trilingual vocabulary with IPA, pronunciation, examples, composite `(level, category)` index, unique `(word, level)`.
5. `haylingo_lessons` — CEFR A1–C2 structured lessons across all 15 sections, indexed on `(level, section, published)`.
6. `haylingo_ai_conversations` — HayLingo Claude AI Teacher conversation history & token usage.
7. `claude_ai_tasks` — Claude tool-calling tasks & admin approval workflow (`pending/running/completed/failed/awaiting_approval/cancelled`).
8. `claude_ai_usage` — Real per-request token, cost, latency, and status telemetry.
9. `claude_ai_security_logs` — Prompt-injection blocks, denied tools, budget rejections, kill-switch events.

---

## 2. Bridge Security Hardening (`database/mysql/bridge.php`)
- Enforced hard **`2MB` (`2,097,152` byte) request body limit** (`HTTP 413`) to prevent memory exhaustion.
- Constant-time Bearer token check (`hash_equals`), `POST`-only enforcement (`405`), PDO `ATTR_EMULATE_PREPARES => false`, typed allowlisted actions only.
- Config file `/home/mdvovqwqjkwglcdq/royalarm-db-config.php` resides outside webroot (`db.royalarm.uk/`), unreachable over HTTP.
- Database user `mdvovqwqjkwglcdq_Database001` is scoped exclusively to its own cPanel database (not `root`).

---

## 3. Manual cPanel Execution Steps (Required Once)
Because this workstation does not have direct SSH write access to `server4` (`2.56.204.8`), perform these steps once on cPanel:

1. Upload the updated local `database/mysql/bridge.php` to `/home/mdvovqwqjkwglcdq/db.royalarm.uk/bridge.php`.
2. Upload `scripts/cpanel-backup.sh` to `/home/mdvovqwqjkwglcdq/scripts/cpanel-backup.sh`.
3. Run in cPanel Terminal:
```bash
php -l ~/db.royalarm.uk/bridge.php
TOKEN=$(php -r '$c = require "/home/mdvovqwqjkwglcdq/royalarm-db-config.php"; echo $c["api_token"] ?? "";')
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"action":"db.migrate_control_v2"}' https://db.royalarm.uk/bridge.php; echo
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"action":"db.migrate_v3"}' https://db.royalarm.uk/bridge.php; echo
curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"action":"db.health"}' https://db.royalarm.uk/bridge.php; echo
```
4. Enable automated daily encrypted-permission gzipped backups + integrity check (14-day retention):
```bash
chmod 700 ~/scripts/cpanel-backup.sh
~/scripts/cpanel-backup.sh
# Then add to cPanel Cron Jobs (daily at 03:15 UTC):
# 15 3 * * * /bin/bash ~/scripts/cpanel-backup.sh >> ~/backups/backup.log 2>&1
```
5. **Restore verification command** (inspect backup SQL safely without overwriting live data):
```bash
gzip -t ~/backups/mysql/mdvovqwqjkwglcdq_Database001_*.sql.gz && sha256sum -c ~/backups/mysql/*.sha256
```
