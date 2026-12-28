-- ============================================================================
-- RoyalArm Unified MySQL / MariaDB Schema
-- Import ONCE in phpMyAdmin (cPanel / ISPmanager / aaPanel).
-- Covers: IT Support / Requests / Admin, HayLingo (armeng), and KinoArm.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ----------------------------------------------------------------------------
-- 1. Core / IT Support / Service Requests / Specialists / Push / Rate Limits
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(120) NOT NULL PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  rate_key VARCHAR(191) NOT NULL PRIMARY KEY,
  attempts INT NOT NULL DEFAULT 1,
  expires_at BIGINT NOT NULL,
  INDEX idx_rate_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_requests (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  created_at VARCHAR(40) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(180) NOT NULL DEFAULT '',
  location VARCHAR(120) NOT NULL,
  request_type VARCHAR(100) NOT NULL,
  service VARCHAR(180) NOT NULL,
  work_format VARCHAR(80) NOT NULL DEFAULT '',
  contact_method VARCHAR(50) NOT NULL DEFAULT '',
  urgency VARCHAR(100) NOT NULL DEFAULT '',
  preferred_date VARCHAR(40) NOT NULL DEFAULT '',
  budget VARCHAR(100) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  INDEX idx_sr_created (created_at),
  INDEX idx_sr_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS specialist_applications (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  created_at VARCHAR(40) NOT NULL,
  reviewed_at VARCHAR(40) DEFAULT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'pending',
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(180) NOT NULL DEFAULT '',
  location VARCHAR(120) NOT NULL,
  specialty VARCHAR(180) NOT NULL,
  experience VARCHAR(100) NOT NULL,
  skills TEXT NOT NULL,
  work_format VARCHAR(100) NOT NULL,
  portfolio VARCHAR(500) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  INDEX idx_spec_status (status),
  INDEX idx_spec_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  endpoint_hash CHAR(64) NOT NULL UNIQUE,
  subscription_json LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. HayLingo (armeng.royalarm.uk)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS haylingo_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  salt VARCHAR(128) NOT NULL,
  hash VARCHAR(255) NOT NULL,
  created_at BIGINT NOT NULL,
  last_login_at BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haylingo_progress (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  email VARCHAR(191) NOT NULL,
  progress_json LONGTEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  CONSTRAINT fk_hl_prog_user FOREIGN KEY (user_id) REFERENCES haylingo_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. KinoArm (kinoarm.royalarm.uk / film.royalarm.uk) — ready for Phase 2
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS kino_genres (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name_hy VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  name_ru VARCHAR(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_providers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(64) NOT NULL UNIQUE,
  kind VARCHAR(32) NOT NULL DEFAULT 'hybrid',
  base_url VARCHAR(255) NOT NULL DEFAULT '',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  requires_key TINYINT(1) NOT NULL DEFAULT 0,
  env_key VARCHAR(80) DEFAULT NULL,
  rate_limit_ms INT NOT NULL DEFAULT 500,
  health_status VARCHAR(32) NOT NULL DEFAULT 'unknown',
  last_sync_at VARCHAR(40) DEFAULT NULL,
  last_error TEXT DEFAULT NULL,
  config_json LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_movies (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title_hy VARCHAR(255) NOT NULL,
  title_en VARCHAR(255) NOT NULL,
  title_ru VARCHAR(255) DEFAULT NULL,
  original_title VARCHAR(255) DEFAULT NULL,
  description_hy TEXT NOT NULL,
  description_en TEXT NOT NULL,
  poster_url VARCHAR(500) DEFAULT NULL,
  backdrop_url VARCHAR(500) DEFAULT NULL,
  release_year INT DEFAULT NULL,
  country VARCHAR(120) DEFAULT NULL,
  duration_min INT DEFAULT NULL,
  age_rating VARCHAR(24) DEFAULT NULL,
  imdb_rating DECIMAL(3,1) DEFAULT NULL,
  tmdb_rating DECIMAL(3,1) DEFAULT NULL,
  rating DECIMAL(3,1) DEFAULT NULL,
  director VARCHAR(180) DEFAULT NULL,
  trailer_url VARCHAR(500) DEFAULT NULL,
  category VARCHAR(32) NOT NULL DEFAULT 'movie',
  languages_json VARCHAR(255) NOT NULL DEFAULT '["en"]',
  best_quality VARCHAR(32) DEFAULT NULL,
  tmdb_id BIGINT DEFAULT NULL UNIQUE,
  imdb_id VARCHAR(32) DEFAULT NULL UNIQUE,
  provider_name VARCHAR(64) DEFAULT NULL,
  external_id VARCHAR(128) DEFAULT NULL,
  views BIGINT UNSIGNED NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  is_playable TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_km_cat (category, is_published, is_playable),
  INDEX idx_km_rating (rating),
  INDEX idx_km_views (views),
  INDEX idx_km_year (release_year),
  INDEX idx_km_prov_ext (provider_name, external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_series (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title_hy VARCHAR(255) NOT NULL,
  title_en VARCHAR(255) NOT NULL,
  title_ru VARCHAR(255) DEFAULT NULL,
  original_title VARCHAR(255) DEFAULT NULL,
  description_hy TEXT NOT NULL,
  description_en TEXT NOT NULL,
  poster_url VARCHAR(500) DEFAULT NULL,
  backdrop_url VARCHAR(500) DEFAULT NULL,
  release_year INT DEFAULT NULL,
  country VARCHAR(120) DEFAULT NULL,
  duration_min INT DEFAULT NULL,
  age_rating VARCHAR(24) DEFAULT NULL,
  imdb_rating DECIMAL(3,1) DEFAULT NULL,
  tmdb_rating DECIMAL(3,1) DEFAULT NULL,
  rating DECIMAL(3,1) DEFAULT NULL,
  director VARCHAR(180) DEFAULT NULL,
  trailer_url VARCHAR(500) DEFAULT NULL,
  status VARCHAR(64) DEFAULT 'Returning Series',
  languages_json VARCHAR(255) NOT NULL DEFAULT '["en"]',
  best_quality VARCHAR(32) DEFAULT NULL,
  tmdb_id BIGINT DEFAULT NULL UNIQUE,
  imdb_id VARCHAR(32) DEFAULT NULL UNIQUE,
  provider_name VARCHAR(64) DEFAULT NULL,
  external_id VARCHAR(128) DEFAULT NULL,
  views BIGINT UNSIGNED NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  is_playable TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ks_rating (rating),
  INDEX idx_ks_views (views)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_seasons (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  series_id BIGINT UNSIGNED NOT NULL,
  season_number INT NOT NULL,
  title VARCHAR(255) DEFAULT NULL,
  overview TEXT DEFAULT NULL,
  poster_url VARCHAR(500) DEFAULT NULL,
  UNIQUE KEY uq_ks_num (series_id, season_number),
  CONSTRAINT fk_kseason_series FOREIGN KEY (series_id) REFERENCES kino_series(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_episodes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  series_id BIGINT UNSIGNED NOT NULL,
  season_number INT NOT NULL,
  episode_number INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  overview TEXT DEFAULT NULL,
  duration_min INT DEFAULT NULL,
  still_url VARCHAR(500) DEFAULT NULL,
  video_url VARCHAR(600) DEFAULT NULL,
  embed_url VARCHAR(600) DEFAULT NULL,
  language VARCHAR(16) NOT NULL DEFAULT 'en',
  quality VARCHAR(32) NOT NULL DEFAULT 'Auto',
  UNIQUE KEY uq_kep_num (series_id, season_number, episode_number),
  CONSTRAINT fk_kep_series FOREIGN KEY (series_id) REFERENCES kino_series(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_video_sources (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  media_type ENUM('movie','episode') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  provider_id INT UNSIGNED DEFAULT NULL,
  label VARCHAR(120) NOT NULL DEFAULT 'Player 1',
  source_type ENUM('embed','hls','mp4') NOT NULL,
  url VARCHAR(500) NOT NULL,
  language VARCHAR(16) NOT NULL DEFAULT 'en',
  quality VARCHAR(32) NOT NULL DEFAULT 'Auto',
  subtitles_json TEXT NOT NULL,
  priority INT NOT NULL DEFAULT 10,
  status ENUM('active','broken','checking') NOT NULL DEFAULT 'active',
  last_checked_at VARCHAR(40) DEFAULT NULL,
  fail_count INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_ksrc (media_type, media_id, url(255)),
  INDEX idx_ksrc_lookup (media_type, media_id, status, priority),
  CONSTRAINT fk_ksrc_prov FOREIGN KEY (provider_id) REFERENCES kino_providers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_movie_genres (
  media_type ENUM('movie','series') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  genre_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (media_type, media_id, genre_id),
  CONSTRAINT fk_kmg_genre FOREIGN KEY (genre_id) REFERENCES kino_genres(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_actors (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  media_type ENUM('movie','series') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  role_name VARCHAR(160) DEFAULT NULL,
  photo_url VARCHAR(500) DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  INDEX idx_kactor_media (media_type, media_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(191) NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  password_salt VARCHAR(128) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  preferred_lang VARCHAR(8) NOT NULL DEFAULT 'hy',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_favorites (
  user_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('movie','series') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  slug VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, media_type, media_id),
  CONSTRAINT fk_kfav_user FOREIGN KEY (user_id) REFERENCES kino_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_watch_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('movie','series') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  season_number INT DEFAULT NULL,
  episode_number INT DEFAULT NULL,
  progress_sec DOUBLE NOT NULL DEFAULT 0,
  duration_sec DOUBLE NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_kwh (user_id, media_type, media_id),
  CONSTRAINT fk_kwh_user FOREIGN KEY (user_id) REFERENCES kino_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  media_type ENUM('movie','series') NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED DEFAULT NULL,
  author_name VARCHAR(120) NOT NULL,
  body TEXT NOT NULL,
  rating TINYINT UNSIGNED DEFAULT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kcom_media (media_type, media_id, created_at),
  CONSTRAINT fk_kcom_user FOREIGN KEY (user_id) REFERENCES kino_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_daily_views (
  day CHAR(10) NOT NULL,
  media_type VARCHAR(16) NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (day, media_type, media_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_import_jobs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  provider_slug VARCHAR(64) NOT NULL,
  job_type VARCHAR(40) NOT NULL DEFAULT 'auto_sync',
  status VARCHAR(32) NOT NULL DEFAULT 'queued',
  items_found INT NOT NULL DEFAULT 0,
  items_imported INT NOT NULL DEFAULT 0,
  items_updated INT NOT NULL DEFAULT 0,
  items_skipped INT NOT NULL DEFAULT 0,
  error_message TEXT DEFAULT NULL,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at VARCHAR(40) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_import_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED DEFAULT NULL,
  level VARCHAR(16) NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  meta_json LONGTEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_kil_job FOREIGN KEY (job_id) REFERENCES kino_import_jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_broken_links (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  source_id BIGINT UNSIGNED DEFAULT NULL,
  media_type VARCHAR(16) NOT NULL,
  media_id BIGINT UNSIGNED NOT NULL,
  url VARCHAR(500) NOT NULL,
  reason TEXT DEFAULT NULL,
  reported_by VARCHAR(120) DEFAULT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at VARCHAR(40) DEFAULT NULL,
  CONSTRAINT fk_kbl_src FOREIGN KEY (source_id) REFERENCES kino_video_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kino_settings (
  setting_key VARCHAR(120) NOT NULL PRIMARY KEY,
  value_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. RoyalArm GEN — Family Tree (gen.royalarm.uk)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS genealogy_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  email VARCHAR(191) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL DEFAULT '',
  salt VARCHAR(128) NOT NULL,
  hash VARCHAR(255) NOT NULL,
  role VARCHAR(24) NOT NULL DEFAULT 'user',
  disabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  last_login_at BIGINT NOT NULL,
  policy_version VARCHAR(32) DEFAULT NULL,
  policy_accepted_at BIGINT DEFAULT NULL,
  INDEX idx_gen_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS genealogy_trees (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  people_json LONGTEXT NOT NULL,
  branches_json LONGTEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  CONSTRAINT fk_gen_tree_user FOREIGN KEY (user_id) REFERENCES genealogy_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Centralized Admin Audit Log
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at VARCHAR(40) NOT NULL,
  action VARCHAR(80) NOT NULL,
  target VARCHAR(180) NOT NULL DEFAULT '',
  details VARCHAR(500) NOT NULL DEFAULT '',
  ip VARCHAR(64) NOT NULL DEFAULT '',
  INDEX idx_aal_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. RoyalArm Control v2 (Dynamic Registry, Sessions, API Keys, Telemetry)
-- ----------------------------------------------------------------------------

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

-- ----------------------------------------------------------------------------
-- Migration 002: HayLingo Auth/CEFR Curriculum + Centralized Claude AI Gateway
-- ----------------------------------------------------------------------------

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
