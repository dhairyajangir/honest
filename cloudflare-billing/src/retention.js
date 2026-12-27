// Scheduled retention purge for error_logs and pageviews.
//
// error_logs rows are diagnostic only: nothing in the Worker reads them
// back except the admin error-list route, and they play no part in
// licensing, metering, or billing. Rows older than 90 days are deleted by
// the daily Cron Trigger configured in wrangler.jsonc.
//
// pageviews rows are aggregate website analytics (path, referrer host,
// GeoIP, device type). They store no IP addresses or personal identifiers
// and are likewise deleted after 90 days.
//
// usage_logs is deliberately NOT purged here. Metering itself uses the
// licenses.used_this_period counter, but usage_logs is the only per-call
// record (license, provider, model, time) available for billing disputes,
// abuse review, and provider-cost reconciliation, and no retention period
// for it has been agreed. Deleting it needs an explicit owner decision;
// see MIGRATIONS.md.
const ERROR_LOG_RETENTION_DAYS = 90;
const ERROR_LOG_RETENTION_SEC = ERROR_LOG_RETENTION_DAYS * 24 * 60 * 60;
const PAGEVIEW_RETENTION_DAYS = 90;

function sqliteUtc(ms) {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

// Deletes error_logs rows created strictly before the retention cutoff.
// A row exactly at the cutoff is kept. Returns the number of rows deleted
// when D1 reports it. Errors propagate so a failing purge is visible as a
// failed Cron invocation instead of silently never running; the fetch
// routes are unaffected either way.
async function purgeOldErrorLogs(env, nowSec = Math.floor(Date.now() / 1000)) {
  const cutoff = nowSec - ERROR_LOG_RETENTION_SEC;
  const result = await env.DB.prepare('DELETE FROM error_logs WHERE created_at < ?').bind(cutoff).run();
  return result?.meta?.changes ?? 0;
}

// pageviews.created_at is SQLite UTC text (`YYYY-MM-DD HH:MM:SS`). A row
// exactly at the cutoff is kept, matching the error_logs purge.
async function purgeOldPageviews(env, nowMs = Date.now()) {
  const cutoff = sqliteUtc(nowMs - PAGEVIEW_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const result = await env.DB.prepare('DELETE FROM pageviews WHERE created_at < ?').bind(cutoff).run();
  return result?.meta?.changes ?? 0;
}

async function handleScheduled(event, env) {
  const deletedErrors = await purgeOldErrorLogs(env);
  console.log(`[billing] Retention purge deleted ${deletedErrors} error_logs row(s) older than ${ERROR_LOG_RETENTION_DAYS} days.`);
  const deletedPageviews = await purgeOldPageviews(env);
  console.log(`[billing] Retention purge deleted ${deletedPageviews} pageviews row(s) older than ${PAGEVIEW_RETENTION_DAYS} days.`);
}

export {
  ERROR_LOG_RETENTION_DAYS,
  PAGEVIEW_RETENTION_DAYS,
  purgeOldErrorLogs,
  purgeOldPageviews,
  handleScheduled,
};
