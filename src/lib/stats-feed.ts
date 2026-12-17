import type { Db } from './db';

/**
 * Counts for Tristan's own dashboard (docs/adr/0014), with Sam's OK. Numbers only: never a customer, an address, an
 * enquiry's words or any money. `m` is always empty: signed-in admins are not counted as visitors in the first place.
 */
export interface StatsFeed {
  v: 1;
  today: string;
  days: { d: string; o: Record<string, number>; m: Record<string, number> }[];
  totals: { o: Record<string, number>; m: Record<string, number> };
}

const TODAY = "(now() AT TIME ZONE 'Europe/London')::date";

export async function statsFeed(db: Db, askedDays: number): Promise<StatsFeed> {
  const days = Number.isInteger(askedDays) ? Math.min(Math.max(askedDays, 1), 400) : 60;
  const rows = await db.query<{ d: string; k: string; n: string | number }>(
    `SELECT to_char(day, 'YYYY-MM-DD') AS d, k, sum(n) AS n FROM (
       SELECT day, kind AS k, n FROM visit_counts
       UNION ALL SELECT (created_at AT TIME ZONE 'Europe/London')::date, 'enquiries', 1 FROM enquiries
       UNION ALL SELECT done_on, 'cleans', 1 FROM jobs WHERE status = 'done'
     ) f WHERE day > ${TODAY} - $1::int AND day <= ${TODAY} GROUP BY 1, 2 ORDER BY 1, 2`,
    [days],
  );
  const [t] = await db.query<{ today: string; people: string | number; enquiries: string | number }>(
    `SELECT to_char(${TODAY}, 'YYYY-MM-DD') AS today, (SELECT count(*) FROM customers) AS people, (SELECT count(*) FROM enquiries) AS enquiries`,
  );
  const byDay = new Map<string, StatsFeed['days'][number]>();
  for (const r of rows) {
    const e = byDay.get(r.d) ?? { d: r.d, o: {}, m: {} };
    e.o[r.k] = Number(r.n);
    byDay.set(r.d, e);
  }
  return { v: 1, today: t!.today, days: [...byDay.values()], totals: { o: { people: Number(t!.people), enquiries: Number(t!.enquiries) }, m: {} } };
}
