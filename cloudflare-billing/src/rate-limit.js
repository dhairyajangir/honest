// Fixed-window rate limiting backed by the license_resend_attempts table.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

const RATE_WINDOW_SEC = 60 * 60;

async function consumeRateLimit(env, bucket, limit, windowSec = RATE_WINDOW_SEC) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSec;
  const row = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM license_resend_attempts WHERE bucket = ? AND created_at > ?'
  )
    .bind(bucket, windowStart)
    .first();
  if (Number(row?.n || 0) >= limit) return true;
  await env.DB.prepare('INSERT INTO license_resend_attempts (bucket, created_at) VALUES (?, ?)').bind(bucket, now).run();
  await env.DB.prepare('DELETE FROM license_resend_attempts WHERE created_at <= ?').bind(windowStart).run();
  return false;
}

// Missing rate-limit table fails open so a schema lag cannot take checkout or support offline.
async function isThrottled(env, bucket, limit) {
  try {
    return await consumeRateLimit(env, bucket, limit, RATE_WINDOW_SEC);
  } catch (err) {
    console.error('[billing] Rate limit check failed.', err?.message || err);
    return false;
  }
}

export {
  RATE_WINDOW_SEC,
  consumeRateLimit,
  isThrottled,
};
