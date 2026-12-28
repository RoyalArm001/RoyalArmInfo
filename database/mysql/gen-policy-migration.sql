-- Existing installations only. Run once before deploying the updated bridge.
-- Leave historical registrations unmarked. No retroactive acceptance.
ALTER TABLE genealogy_users
  ADD COLUMN policy_version VARCHAR(32) DEFAULT NULL,
  ADD COLUMN policy_accepted_at BIGINT DEFAULT NULL;
