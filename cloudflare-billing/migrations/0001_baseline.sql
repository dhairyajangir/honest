-- 0001_baseline.sql
--
-- Baseline migration: records the schema that already exists in production
-- (see ../schema.sql, which this file reproduces statement-for-statement).
-- Every statement is CREATE ... IF NOT EXISTS, so applying this to the
-- existing database is a no-op for the tables themselves; it only starts
-- D1 migration tracking (the d1_migrations table Wrangler maintains).
-- Applying it to a fresh database creates the full current schema.
--
-- Future schema changes go in new numbered files in this directory
-- (0002_..., 0003_...), never by editing this file. See ../MIGRATIONS.md.

CREATE TABLE IF NOT EXISTS licenses (
  license_key TEXT PRIMARY KEY,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  stripe_session_id TEXT UNIQUE,
  email TEXT,
  plan TEXT NOT NULL DEFAULT 'starter',
  status TEXT NOT NULL DEFAULT 'active',
  monthly_limit INTEGER NOT NULL DEFAULT 150,
  used_this_period INTEGER NOT NULL DEFAULT 0,
  period_start INTEGER,
  period_end INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  license_key TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_links (
  payment_id TEXT PRIMARY KEY,
  subscription_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_links_subscription ON payment_links (subscription_id);

CREATE TABLE IF NOT EXISTS enterprise_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  team_size TEXT,
  message TEXT,
  created_at INTEGER NOT NULL
);

-- One row per license. sent_at is set only after Email Service accepts the message,
-- so a webhook retry can send again after a failure and will not send a second copy.
CREATE TABLE IF NOT EXISTS license_emails (
  license_key TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  sent_at INTEGER,
  last_error TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS license_resend_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_license_resend_bucket ON license_resend_attempts (bucket, created_at);

CREATE TABLE IF NOT EXISTS error_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app_version TEXT,
  platform TEXT,
  arch TEXT,
  source TEXT NOT NULL,
  message TEXT NOT NULL,
  stack TEXT,
  context TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_error_logs_created ON error_logs (created_at);

-- Webhook ids already accepted. A replay inside the signature window must not
-- reset usage or provision a second license. The worker also creates this
-- table on first use if it is missing.
CREATE TABLE IF NOT EXISTS webhook_receipts (
  webhook_id TEXT PRIMARY KEY,
  received_at INTEGER NOT NULL
);
