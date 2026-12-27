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

-- Cookie-free website pageviews. No IP, cookies, full User-Agent, or query strings.
CREATE TABLE IF NOT EXISTS pageviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  path TEXT NOT NULL,
  referrer_host TEXT,
  country TEXT,
  region TEXT,
  city TEXT,
  device_type TEXT
);

CREATE INDEX IF NOT EXISTS idx_pageviews_created ON pageviews (created_at);

CREATE INDEX IF NOT EXISTS idx_pageviews_geo ON pageviews (country, region, city);
