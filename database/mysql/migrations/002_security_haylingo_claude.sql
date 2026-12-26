-- ============================================================================
-- RoyalArm Security, HayLingo v2 & Claude AI Gateway Migration (002)
-- 100% Additive & Idempotent — preserves all existing tables and user data.
-- Compatible with cPanel MySQL 8.0+ / MariaDB 10.6+ (utf8mb4_unicode_ci).
-- ============================================================================

CREATE TABLE IF NOT EXISTS haylingo_profiles (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  display_name VARCHAR(120) NOT NULL DEFAULT '',
  email_verified TINYINT(1) NOT NULL DEFAULT 0,
  email_verified_at BIGINT DEFAULT NULL,
  suspended TINYINT(1) NOT NULL DEFAULT 0,
  failed_login_attempts INT NOT NULL DEFAULT 0,
  locked_until BIGINT DEFAULT NULL,
  target_level VARCHAR(8) NOT NULL DEFAULT 'A1',
  preferred_lang VARCHAR(8) NOT NULL DEFAULT 'hy',
  daily_goal_minutes INT NOT NULL DEFAULT 15,
  updated_at BIGINT NOT NULL DEFAULT 0,
  INDEX idx_hlp_suspended (suspended),
  INDEX idx_hlp_verified (email_verified)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_sessions (
  session_id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  ip VARCHAR(64) NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  revoked_at BIGINT DEFAULT NULL,
  INDEX idx_hls_user (user_id, revoked_at),
  INDEX idx_hls_exp (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_auth_tokens (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  email VARCHAR(191) NOT NULL,
  token_type VARCHAR(32) NOT NULL,
  expires_at BIGINT NOT NULL,
  used_at BIGINT DEFAULT NULL,
  created_ip VARCHAR(64) NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  INDEX idx_hlat_user_type (user_id, token_type),
  INDEX idx_hlat_exp (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_vocabulary (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  word VARCHAR(120) NOT NULL,
  armenian VARCHAR(255) NOT NULL,
  russian VARCHAR(255) NOT NULL DEFAULT '',
  pronunciation VARCHAR(180) NOT NULL DEFAULT '',
  ipa VARCHAR(120) NOT NULL DEFAULT '',
  example_en VARCHAR(400) NOT NULL DEFAULT '',
  example_hy VARCHAR(400) NOT NULL DEFAULT '',
  example_ru VARCHAR(400) NOT NULL DEFAULT '',
  level VARCHAR(8) NOT NULL DEFAULT 'A1',
  category VARCHAR(64) NOT NULL DEFAULT 'Vocabulary',
  audio_url VARCHAR(500) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  UNIQUE KEY uq_hlv_word_level (word, level),
  INDEX idx_hlv_level_cat (level, category),
  INDEX idx_hlv_cat (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_lessons (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title_en VARCHAR(200) NOT NULL,
  title_hy VARCHAR(200) NOT NULL,
  title_ru VARCHAR(200) NOT NULL DEFAULT '',
  section VARCHAR(64) NOT NULL DEFAULT 'Daily Lessons',
  level VARCHAR(8) NOT NULL DEFAULT 'A1',
  summary_hy VARCHAR(500) NOT NULL DEFAULT '',
  content_json MEDIUMTEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  published TINYINT(1) NOT NULL DEFAULT 1,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_hll_level_sec (level, section, published),
  INDEX idx_hll_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_ai_conversations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL DEFAULT '',
  guest_id VARCHAR(64) NOT NULL DEFAULT '',
  mode VARCHAR(40) NOT NULL DEFAULT 'tutor',
  level VARCHAR(8) NOT NULL DEFAULT 'A1',
  prompt TEXT NOT NULL,
  response TEXT NOT NULL,
  tokens_in INT NOT NULL DEFAULT 0,
  tokens_out INT NOT NULL DEFAULT 0,
  model VARCHAR(80) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_hlai_user (user_id, created_at),
  INDEX idx_hlai_guest (guest_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claude_ai_tasks (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  actor VARCHAR(120) NOT NULL,
  app_id VARCHAR(64) NOT NULL DEFAULT 'control',
  title VARCHAR(200) NOT NULL,
  prompt TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  model VARCHAR(80) NOT NULL DEFAULT '',
  requested_tools_json TEXT NOT NULL,
  tool_calls_json MEDIUMTEXT NOT NULL,
  result_text MEDIUMTEXT,
  error_text VARCHAR(500) NOT NULL DEFAULT '',
  approved_by VARCHAR(120) NOT NULL DEFAULT '',
  approved_at VARCHAR(40) DEFAULT NULL,
  tokens_in INT NOT NULL DEFAULT 0,
  tokens_out INT NOT NULL DEFAULT 0,
  cost_usd DECIMAL(10,6) NOT NULL DEFAULT 0.000000,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_cait_status (status, created_at),
  INDEX idx_cait_app (app_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claude_ai_usage (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  app_id VARCHAR(64) NOT NULL,
  actor VARCHAR(120) NOT NULL DEFAULT '',
  model VARCHAR(80) NOT NULL,
  endpoint VARCHAR(80) NOT NULL,
  tokens_in INT NOT NULL DEFAULT 0,
  tokens_out INT NOT NULL DEFAULT 0,
  cost_usd DECIMAL(10,6) NOT NULL DEFAULT 0.000000,
  latency_ms INT NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'ok',
  error_code VARCHAR(64) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_caiu_time (created_at),
  INDEX idx_caiu_app (app_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claude_ai_security_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(80) NOT NULL,
  severity VARCHAR(16) NOT NULL DEFAULT 'medium',
  app_id VARCHAR(64) NOT NULL DEFAULT '',
  actor VARCHAR(120) NOT NULL DEFAULT '',
  ip VARCHAR(64) NOT NULL DEFAULT '',
  details VARCHAR(500) NOT NULL DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_cais_time (created_at),
  INDEX idx_cais_sev (severity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
