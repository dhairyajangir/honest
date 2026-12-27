-- 0002_pageviews.sql
--
-- Cookie-free website pageview log for beinghonest.here. Each row is one
-- page load: sanitized path, external referrer hostname, Cloudflare GeoIP
-- country/region/city, and a coarse device type. No IP addresses, cookies,
-- full User-Agent strings, query parameters, or other personal data.
-- Rows older than 90 days are deleted by the Worker's daily retention purge.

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
