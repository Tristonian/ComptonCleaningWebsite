import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getEnv } from '@/lib/env';
import { statsFeed } from '@/lib/stats-feed';

export const dynamic = 'force-dynamic';

function keyOk(given: string | null): boolean {
  const expected = getEnv('STATS_FEED_KEY');
  if (!expected || expected.length < 24 || !given) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/** GET /api/stats/feed: counts only, for Tristan's dashboard (docs/adr/0014). 404 without the right `x-stats-key`. */
export async function GET(req: Request) {
  if (!keyOk(req.headers.get('x-stats-key'))) return NextResponse.json({ error: 'not found' }, { status: 404 });
  try {
    const days = Number(new URL(req.url).searchParams.get('days') ?? 60);
    return NextResponse.json(await statsFeed(getDb(), days), { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    console.error('[stats feed] failed:', err);
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
