Fifteen questions cover most system design interviews. For each one: the topics it draws on, the **hard part** where the interview is won or lost, and a one-paragraph outline of a strong answer. Use these as practice prompts with a 45-minute timer.

| # | Question | Topics | The hard part |
| --- | --- | --- | --- |
| 1 | URL shortener | IDs, caching, databases | Unique short codes; read caching; 301 vs 302 |
| 2 | Rate limiter | Resilience, caching, consistency | Atomic token bucket in Redis; what happens when Redis is down |
| 3 | News feed (Twitter/Instagram) | Caching, databases, streams | Fan-out on write vs read; the celebrity hybrid |
| 4 | Chat (WhatsApp) | APIs, databases, streams, consistency | Connection servers, per-chat ordering, offline delivery |
| 5 | Notification system | Streams, resilience | Fan-out, provider rate limits, dedupe, preferences |
| 6 | Video platform (YouTube) | Storage, caching, streams | Transcoding pipeline, adaptive bitrate, CDN |
| 7 | Ride hailing / food delivery | Geo, APIs, consistency, streams | Live locations, matching, surge |
| 8 | Ticket booking | Databases, consistency, resilience | Seat holds with expiry; no double booking; flash sales |
| 9 | Payments / checkout | Databases, consistency, streams, security | Idempotency, sagas, webhooks, reconciliation |
| 10 | Google Drive / Dropbox | Storage, databases, consistency | Chunked uploads, dedupe, sync conflicts |
| 11 | Typeahead | Search, caching | Prefix index, offline aggregation, per-prefix cache |
| 12 | Web crawler | Streams, storage, resilience | URL frontier, per-domain politeness, Bloom-filter dedupe |
| 13 | Leaderboard | Caching, databases | Sorted sets, sharding by game, top-K vs exact rank |
| 14 | Google Docs | Consistency, APIs | OT or CRDTs, WebSocket broadcast, version history |
| 15 | Metrics / logging platform | Streams, databases, operations | Kafka ingestion, time-series storage, downsampling |

## Outlines

**2. Rate limiter.** Requirements: per user, per IP, per API key; burst vs sustained; distributed across many gateway nodes. A token bucket per key in Redis, updated atomically by a Lua script (refill + take in one step), keys with a TTL. Return 429 + `Retry-After`. Deep dive: Redis down → fail open with a local in-memory limiter as a backstop; hot keys → shard by key; multi-region → per-region limits or approximate global sync.

**3. News feed.** Posts in a store sharded by post id; follow graph; per-user inbox lists (Redis or Cassandra) filled by async fan-out workers from a queue. Hybrid: accounts above ~100k followers are pulled at read time and merged. Ranking as a separate stage. Pagination by cursor. Deep dive: the celebrity threshold, inbox size caps, backfilling a new follower's feed, deleting a post (tombstones).

**4. Chat.** Clients hold WebSockets to **connection servers** (a stateful, L4-balanced tier); a presence/session service maps user → connection server. Messages are written to a store partitioned by conversation with time-sortable ids (ordering per chat), then routed to online recipients via pub/sub, or queued for push notifications when they're offline. Delivery and read receipts are messages too. Deep dive: ordering and dedupe (client message ids), group fan-out, reconnect and resync from the last seen id, end-to-end encryption at a high level.

**6. Video platform.** Presigned multipart uploads to object storage → a queue → a transcoding DAG (multiple resolutions and codecs, segmented for HLS/DASH) → a CDN. Metadata in SQL, view counts via streams. Deep dive: adaptive bitrate, CDN cost (most views go to the top 1% of videos), resumable uploads, copyright and moderation pipelines.

**8. Ticket booking.** Seats as rows with a state machine; holds through a conditional UPDATE with expiry; payment confirms only a valid hold; a unique constraint as the final guard; idempotency keys on payment. Flash sales: a virtual waiting room (a queue/token system) meters users in; inventory counters in Redis for display only. Deep dive: hold expiry sweeping, partial payments, oversell protection under retries.

**9. Payments.** Idempotency keys end to end; an orchestrated saga; a **double-entry ledger** (append-only, every transaction balances); provider webhooks verified and deduped; daily reconciliation against provider reports; outbox for events. Deep dive: exactly-once effects, refunds as compensations, handling an "unknown" provider state (query, don't retry blindly).

**10. Drive / Dropbox.** Files split into ~4 MB chunks, content-addressed (hash → dedupe across users), uploaded in parallel and resumably; metadata service (file tree, versions) in SQL; a sync service pushes change notifications; conflicts create "conflicted copies" (or merge for structured data). Deep dive: delta sync, offline edits, sharing permissions.

**12. Web crawler.** A URL frontier with per-domain queues (politeness: one request per domain every few seconds, respect robots.txt); a Bloom filter + database for seen URLs; fetchers → a content store → parsers emit new URLs; priority by importance and freshness. Deep dive: dedupe of near-identical pages (SimHash), traps (infinite calendars), recrawl scheduling.

**13. Leaderboard.** Redis sorted sets (`ZINCRBY`, `ZREVRANGE` for top-K, `ZREVRANK` for a player's rank), one per game and time window; persistence to a database; shard huge boards by score range or keep exact rank only near the top and approximate the rest. Deep dive: ties, time windows (daily/weekly), anti-cheat validation server-side.

**14. Google Docs.** Clients send operations over WebSockets to a document session server (one owner per doc); concurrent edits are merged with **OT** (central server transforms operations) or **CRDTs** (merge anywhere, including offline); periodic snapshots + an operation log give version history; presence (cursors) is ephemeral pub/sub. Deep dive: OT vs CRDT trade-offs, scaling hot documents, permissions.

**15. Metrics / logging platform.** Agents batch and ship to Kafka; stream processors aggregate; time-series storage with **downsampling** (raw for 2 days, 1-min rollups for 30 days, 1-hour for a year); logs to object storage with an index (Loki-style labels) or Elasticsearch for hot data; query layer with caching. Deep dive: high-cardinality labels, back-pressure when ingestion spikes, multi-tenant quotas.

*(Questions 1, 5, 7 and 11 are covered in depth by the URL shortener walkthrough, the queue and stream sections, the case study and the typeahead material.)*
