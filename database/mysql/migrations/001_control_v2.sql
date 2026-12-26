-- ============================================================================
-- RoyalArm Control v2 — Non-destructive Additive MySQL / MariaDB Migration
-- Safe to run repeatedly (CREATE TABLE IF NOT EXISTS). Preserves all data.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS control_apps (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  domain VARCHAR(191) NOT NULL,
  url VARCHAR(500) NOT NULL,
  health_url VARCHAR(500) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT 'web',
  repo VARCHAR(160) NOT NULL DEFAULT '',
  branch VARCHAR(64) NOT NULL DEFAULT 'main',
  public_index TINYINT(1) NOT NULL DEFAULT 1,
  standalone TINYINT(1) NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  maintenance TINYINT(1) NOT NULL DEFAULT 0,
  maintenance_note VARCHAR(255) NOT NULL DEFAULT '',
  registrations_open TINYINT(1) NOT NULL DEFAULT 1,
  feature_flags_json LONGTEXT NOT NULL,
  config_json LONGTEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_capps_domain (domain),
  INDEX idx_capps_cat (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_admin_sessions (
  session_id VARCHAR(64) NOT NULL PRIMARY KEY,
  actor VARCHAR(120) NOT NULL DEFAULT 'admin',
  role VARCHAR(32) NOT NULL DEFAULT 'super_admin',
  ip VARCHAR(64) NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  revoked_at BIGINT DEFAULT NULL,
  INDEX idx_csess_exp (expires_at),
  INDEX idx_csess_rev (revoked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_api_keys (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  key_prefix VARCHAR(24) NOT NULL,
  key_hash CHAR(64) NOT NULL UNIQUE,
  role VARCHAR(32) NOT NULL DEFAULT 'operator',
  scopes_json TEXT NOT NULL,
  created_by VARCHAR(120) NOT NULL DEFAULT 'admin',
  created_at BIGINT NOT NULL,
  last_used_at BIGINT DEFAULT NULL,
  expires_at BIGINT DEFAULT NULL,
  revoked_at BIGINT DEFAULT NULL,
  INDEX idx_ckeys_rev (revoked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_incidents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  app_id VARCHAR(64) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'online',
  http_status INT NOT NULL DEFAULT 0,
  latency_ms INT NOT NULL DEFAULT 0,
  message VARCHAR(300) NOT NULL DEFAULT '',
  checked_at VARCHAR(40) NOT NULL,
  INDEX idx_cinc_app_time (app_id, checked_at),
  INDEX idx_cinc_time (checked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_security_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(80) NOT NULL,
  severity VARCHAR(16) NOT NULL DEFAULT 'info',
  actor VARCHAR(120) NOT NULL DEFAULT '',
  ip VARCHAR(64) NOT NULL DEFAULT '',
  target VARCHAR(180) NOT NULL DEFAULT '',
  details VARCHAR(500) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_csec_time (created_at),
  INDEX idx_csec_sev (severity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_user_links (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  canonical_name VARCHAR(120) NOT NULL,
  primary_email VARCHAR(191) NOT NULL DEFAULT '',
  source_app VARCHAR(40) NOT NULL,
  source_user_id VARCHAR(64) NOT NULL,
  notes VARCHAR(300) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  UNIQUE KEY uq_cul_src (source_app, source_user_id),
  INDEX idx_cul_email (primary_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS control_backups (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  label VARCHAR(160) NOT NULL,
  scope VARCHAR(40) NOT NULL DEFAULT 'ecosystem',
  tables_json TEXT NOT NULL,
  row_counts_json TEXT NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_by VARCHAR(120) NOT NULL DEFAULT 'admin',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_cbkp_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
