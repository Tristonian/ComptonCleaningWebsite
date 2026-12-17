// Counting a visit (docs/adr/0014). Handled here, before Next.js, because the free Workers plan allows 10ms of CPU a request.
// The only thing kept is a number per day. No IP, cookie, user agent, path or referrer is read into it or stored.

/** `$1` true = the visitor came from outside the site. Adds one view, and one arrival when it applies. */
export const COUNT_VISIT_SQL = `INSERT INTO visit_counts (day, kind, n)
  SELECT (now() AT TIME ZONE 'Europe/London')::date, k, 1 FROM unnest(CASE WHEN $1::boolean THEN ARRAY['views','arrivals'] ELSE ARRAY['views'] END) k
  ON CONFLICT (day, kind) DO UPDATE SET n = visit_counts.n + 1`;

/**
 * What a POST to /api/visit means, or null if it should not count: wrong site, signed-in admin, or junk.
 * @param {Request} request
 * @param {string} body 'a' (arrived from outside) or 'v' (another page of this site)
 * @returns {{ arrival: boolean } | null}
 */
export function visitOf(request, body) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return null;
  if ((request.headers.get('cookie') ?? '').includes('cc_session=')) return null;
  return body === 'a' ? { arrival: true } : body === 'v' ? { arrival: false } : null;
}
