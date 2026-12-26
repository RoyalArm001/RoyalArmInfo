#!/usr/bin/env bash
# ============================================================================
# RoyalArm cPanel Automated MySQL Backup & Integrity Verification Script
# Reads credentials from /home/mdvovqwqjkwglcdq/royalarm-db-config.php (never
# hardcodes secrets). Schedule via cPanel Cron Jobs (e.g. daily at 03:15):
#   15 3 * * * /bin/bash ~/scripts/cpanel-backup.sh >> ~/backups/backup.log 2>&1
# ============================================================================
set -euo pipefail

CONFIG_FILE="${HOME}/royalarm-db-config.php"
BACKUP_DIR="${HOME}/backups/mysql"
RETENTION_DAYS=14
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

if [ ! -r "${CONFIG_FILE}" ]; then
  echo "[ERROR] Missing readable config file: ${CONFIG_FILE}" >&2
  exit 1
fi

eval "$(php -r '
  $c = require getenv("HOME") . "/royalarm-db-config.php";
  echo "DB_HOST=" . escapeshellarg((string)($c["host"] ?? "127.0.0.1")) . "\n";
  echo "DB_PORT=" . escapeshellarg((string)($c["port"] ?? "3306")) . "\n";
  echo "DB_NAME=" . escapeshellarg((string)($c["database"] ?? "")) . "\n";
  echo "DB_USER=" . escapeshellarg((string)($c["user"] ?? "")) . "\n";
  echo "DB_PASS=" . escapeshellarg((string)($c["password"] ?? "")) . "\n";
')"

TMP_CNF="$(mktemp)"
chmod 600 "${TMP_CNF}"
trap 'rm -f "${TMP_CNF}"' EXIT

cat > "${TMP_CNF}" <<EOF
[client]
host=${DB_HOST}
port=${DB_PORT}
user=${DB_USER}
password=${DB_PASS}
EOF

OUT_FILE="${BACKUP_DIR}/${DB_NAME}_${STAMP}.sql.gz"
SHA_FILE="${OUT_FILE}.sha256"

mysqldump --defaults-extra-file="${TMP_CNF}" \
  --single-transaction --quick --routines --triggers \
  --default-character-set=utf8mb4 "${DB_NAME}" | gzip -9 > "${OUT_FILE}"

chmod 600 "${OUT_FILE}"
sha256sum "${OUT_FILE}" > "${SHA_FILE}"
chmod 600 "${SHA_FILE}"

# Integrity verification: verify gzip stream & presence of SQL table definitions
gzip -t "${OUT_FILE}"
TABLE_COUNT="$(zgrep -c '^CREATE TABLE' "${OUT_FILE}" || true)"
if [ "${TABLE_COUNT}" -lt 1 ]; then
  echo "[ERROR] Backup verification failed: no CREATE TABLE statements in ${OUT_FILE}" >&2
  exit 1
fi

# Prune old backups beyond retention window
find "${BACKUP_DIR}" -type f -name "${DB_NAME}_*.sql.gz*" -mtime +"${RETENTION_DAYS}" -delete

echo "[OK] ${STAMP} backed up ${DB_NAME} (${TABLE_COUNT} tables) -> ${OUT_FILE}"
