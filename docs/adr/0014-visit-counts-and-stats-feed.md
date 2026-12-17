# ADR 0014: Counting visits, and a counts-only feed for Tristan's dashboard

Status: accepted (2026-12-17). Not yet deployed.

## Context
Nothing showed whether the site was being visited. Tristan looks after it and wants that beside his other projects.

## Decision
1. **Plain daily totals** (`visit_counts`, migration 0015): pages viewed, and arrivals from outside the site. No cookie, no IP,
   nothing about the visitor. The page sends one small request (`VisitBeacon`), never from /admin.
2. **Counted in the Worker, before Next** (`worker/visit.mjs`): the free plan's 10ms CPU limit (ADR 0013) rules out a full
   app request per visit, and a server-side count would miss pages served from the edge cache.
3. **`GET /api/stats/feed`** gives daily visits, enquiries and cleans to whoever holds `STATS_FEED_KEY`; anyone else gets a 404.
   **No money, names, addresses or messages.**

## Consequences
- Each visit adds one Worker request and one small database write.
- The privacy page says visits are counted.
