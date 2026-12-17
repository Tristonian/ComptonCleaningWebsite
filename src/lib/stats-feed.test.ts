import { beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { makeTestDb } from '../../test/pg-test-db';
import type { Db } from './db';
import { statsFeed } from './stats-feed';
import { COUNT_VISIT_SQL, visitOf } from '../../worker/visit.mjs';

let db: Db;
let pg: PGlite;
beforeEach(async () => {
  ({ db, pg } = await makeTestDb());
});

describe('visit counts', () => {
  it('adds up views and arrivals for the day and feeds them back', async () => {
    await pg.query(COUNT_VISIT_SQL, [true]);
    await pg.query(COUNT_VISIT_SQL, [false]);
    await pg.query(COUNT_VISIT_SQL, [true]);
    await pg.query("INSERT INTO enquiries (name, address, contact, locale) VALUES ('Jo', '1 High St', 'jo@example.com', 'en')");
    const feed = await statsFeed(db, 30);
    expect(feed.days).toEqual([{ d: feed.today, o: { arrivals: 2, enquiries: 1, views: 3 }, m: {} }]);
    expect(feed.totals.o).toMatchObject({ enquiries: 1, people: 0 });
    expect(JSON.stringify(feed)).not.toMatch(/Jo|High St|@/);
  });

  it('only counts a same-site POST from a visitor', () => {
    const origin = 'https://comptoncleaning.co.uk';
    const req = (headers: Record<string, string>) => new Request(`${origin}/api/visit`, { method: 'POST', headers });
    expect(visitOf(req({ origin }), 'a')).toEqual({ arrival: true });
    expect(visitOf(req({ origin }), 'v')).toEqual({ arrival: false });
    expect(visitOf(req({ origin }), 'junk')).toBeNull();
    expect(visitOf(req({ origin: 'https://evil.example' }), 'a')).toBeNull();
    expect(visitOf(req({}), 'a')).toBeNull();
    expect(visitOf(req({ origin, cookie: 'cc_session=abc' }), 'a')).toBeNull();
  });
});
