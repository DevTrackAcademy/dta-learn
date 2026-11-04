# System Design: Course Plan (two courses)

Built from `concept-lab-course-structure.md` and `concept-lab-learning-material.md`, following `course-design.md`. The original 12 modules were regrouped into two levels: everything a beginner needs to reach intermediate goes in Level 1, and the distributed-systems depth, failure engineering and senior interview material goes in Level 2. The three source files are kept unchanged as reference.

| | **Level 1: System Design Foundations** | **Level 2: System Design: Intermediate to Senior** |
| --- | --- | --- |
| Slug | `system-design-foundations` | `system-design-intermediate-to-senior` |
| Level / price | beginner · ₹499 (`pricePaise: 49900`) | advanced · ₹799 (`pricePaise: 79900`) |
| Hours | ~10 | ~13 |
| Sections | 10 | 12 |
| Articles | 16 (2 free previews) | 23 (2 free previews) |
| Videos | 12 (placeholders in articles) | 13 |
| Labs | 11: 8 Python compile, 1 SQLite compile, 1 web, 1 terminal (seeded challenge) | 12 Python compile |
| Interactive sessions | 10 (required) | 12 (required) |
| Quizzes | 10 (66 questions, including a 15-question final) | 12 (86 questions, including a 20-question mock exam) |
| Animations in articles | 8 embeds | 8 embeds |

Prices are placeholders: change `isFree` / `pricePaise` in each `course.ts`.

**Verification mix.** All 21 compile labs are **server-verified** on Judge0 with hidden tests. The terminal lab `sd1-latency-detective` uses three new **seeded challenge** generators, so each learner gets different logs and the answer is checked on the server. Quizzes and check scenes are server-graded. Hands-on session scenes and the web lab are client-verified.

## Files

```text
content/system-design/
  COURSE-PLAN.md                 ← this file
  foundations/course.ts          ← Level 1 sections, items, quizzes
  foundations/sessions.ts        ← Level 1 practice sessions
  foundations/articles/*.md      ← 16 articles
  advanced/course.ts             ← Level 2
  advanced/sessions.ts
  advanced/articles/*.md         ← 23 articles
labs/sd1-*/lab.yaml              ← 11 Level 1 labs
labs/sd2-*/lab.yaml              ← 12 Level 2 labs
content/interactives/sd-*/       ← 14 new animations (9 have a session "goal" mode)
src/lib/labs/challenges.ts       ← +3 seeded generators: p95-latency, slow-requests, error-burst
content/github-foundations/load-article.ts  ← now also exports loadArticle(dir, file)
```

Both courses are registered in `content/courses.ts`.

## Level 1 outline

Legend: 🎬 video · 📄 article · 🧪 lab · 🎮 session · ❓ quiz · ⭐ free preview · ✨ embeds an animation

1. **Thinking at Scale**: 🎬📄⭐ Welcome · 🎬📄⭐✨ Scaling up and out (`sd-scale-out`) · 📄 Estimation · 🧪 `sd1-capacity-estimator` · 🎮 size a fleet (`sd-scale-out` goal) + estimates · ❓
2. **How a Request Travels**: 🎬📄✨ From URL to response (`sd-request-path`) · 📄 API design · 🧪 `sd1-cursor-pagination` (SQLite) · 🎮 API styles, status codes, idempotency · ❓
3. **Load Balancing**: 🎬📄✨ (`sd-load-balancer`) · 🧪 `sd1-load-balancer` · 🎮 survive a crash (`sd-load-balancer` goal), L4/L7 · ❓
4. **Caching and CDNs**: 🎬📄✨ (`sd-cache-aside`) · 🧪 `sd1-lru-cache` · 🎮 tune a cache (goal), strategies, failure → fix · ❓
5. **Databases**: 🎬📄 Choosing · 📄✨ Scaling (`sd-replication` lag mode) · 🧪 `sd1-db-router` · 🎮 pick the store, next scaling step, index · ❓
6. **Queues**: 🎬📄✨ (`sd-queue`) · 🧪 `sd1-job-queue` · 🎮 drain the rush (`sd-queue` goal), queue/pubsub/log · ❓
7. **Files and Search**: 🎬📄 · 🧪 `sd1-typeahead` (web) · 🎮 upload flow, search option, CDC · ❓
8. **Security Basics**: 🎬📄 · 🧪 `sd1-auth-guard` · 🎮 401/403/200, attacks → defences · ❓
9. **Keeping It Up and Seeing Inside**: 🎬📄✨ Rate limits (`sd-token-bucket`) · 🧪 `sd1-token-bucket` · 🎬📄✨ Observability (`sd-canary`) · 🧪 `sd1-latency-detective` (terminal, seeded, server-verified) · 🎮 tune a limit (goal), alerting, deploys · ❓
10. **Capstone: Your First Design**: 📄 Interview framework · 🎬📄 URL shortener walkthrough · 🧪 `sd1-url-shortener` · 🎮 run the interview · ❓ Final exam (15)

## Level 2 outline

1. **Trade-offs**: 🎬📄⭐ Welcome · 🎬📄⭐✨ CAP/PACELC (`sd-replication` cap mode) · 📄 Availability maths · 🧪 `sd2-availability-math` · 🎮 CP/AP, nines, budgets · ❓
2. **Partitioning**: 🎬📄✨ Consistent hashing (`sd-hash-ring`) · 📄 Sharding · 🧪 `sd2-consistent-hashing` · 🎮 grow 4 → 5 nodes (goal), shard keys · ❓
3. **Replication and Consensus**: 🎬📄✨ Quorums and Raft (`sd-quorum`) · 📄 Time, order and IDs · 🧪 `sd2-quorum-and-clocks` · 🎮 pick W/R (goal), cluster sizing, vector clocks · ❓
4. **Transactions Across Services**: 🎬📄✨ 2PC, sagas, outbox (`sd-saga`) · 📄 Idempotency and locks · 🧪 `sd2-saga-orchestrator` · 🎮 compensations, which tool · ❓
5. **Streams**: 🎬📄✨ Logs and streams (`sd-partitions`) · 📄 Fan-out, CQRS, event sourcing · 🧪 `sd2-feed-fanout` · 🎮 size a topic (goal), fan-out · ❓
6. **Architecture**: 🎬📄 · 🧪 `sd2-event-sourcing` · 🎮 which architecture, smells → fixes · ❓
7. **Resilience Engineering**: 🎬📄✨ (`sd-retry-storm`) · 📄 Disaster recovery · 🧪 `sd2-circuit-breaker` · 🎮 stop the storm (goal), DR pattern · ❓
8. **Data at Scale**: 🎬📄 Caching at scale · 📄 Isolation and double booking · 🧪 `sd2-seat-booking` · 🎮 anomalies, locking · ❓
9. **Geo, Search, Probabilistic**: 🎬📄✨ Geo and search (`sd-geohash`) · 📄 Bloom/HLL/sketches · 🧪 `sd2-geo-and-bloom` · 🎮 · ❓
10. **Security at Scale**: 🎬📄 · 🧪 `sd2-webhook-signatures` · 🎮 OAuth flows, zero trust · ❓
11. **Operating at Scale**: 🎬📄✨ (`sd-canary`) · 🧪 `sd2-burn-rate` · 🎮 burn rates, canary verdicts · ❓
12. **Interview Mastery and Capstone**: 📄 Senior playbook · 🎬📄 Case study (order #HYD-48213) · 📄 15 classic questions · 🧪 `sd2-capstone-dispatch` · 🎮 deep dives, trade-off answers · ❓ Mock exam (20)

## Animations (`content/interactives/sd-*`)

| Slug | What it shows | Goal mode (session) |
| --- | --- | --- |
| `sd-scale-out` | Scale up vs out: utilisation, p99, drops, cost, failing a server | Serve 30k QPS ≤ 70% busy, N + 1, fewest servers |
| `sd-request-path` | Hop-by-hop latency: DNS → TLS → CDN → LB → gateway → service → cache → DB | – |
| `sd-load-balancer` | Round robin vs least connections, crash, health checks | Least connections + health checks |
| `sd-cache-aside` | LRU + TTL over a skewed workload; stale reads without invalidation | ≥ 80% hits, 0 stale, ≤ 8 slots |
| `sd-replication` | `lag` mode: replica lag and read-your-writes; `cap` mode: partition, CP vs AP | – |
| `sd-queue` | Spike absorption, worker sizing, poison message, DLQ | Drain the rush within 60 s, fewest workers |
| `sd-token-bucket` | Live bucket, bursts, scraper, 429 + Retry-After | Let a bursty user in, hold a scraper ≤ 3/s |
| `sd-hash-ring` | Modulo vs ring, virtual nodes, % keys moved, load balance | 4 → 5 nodes, ≤ 30% moved, ≤ 1.4× imbalance |
| `sd-quorum` | N/W/R, worst-case reads, replicas down | W and R for N = 3 that are consistent and survive 1 failure |
| `sd-saga` | Orchestrated saga; choose the failing step; reverse compensations | – |
| `sd-partitions` | Keys → partitions, consumer groups, idle consumers, hot key | 600 events/s, no lag, no idle consumers |
| `sd-retry-storm` | Retries × layers, jitter, budget, breaker; metastable failure | Recover after the outage with ≥ 1 retry |
| `sd-geohash` | Cell search: all vs my cell vs 9 cells; edge misses | – |
| `sd-canary` | Big-bang vs canary, bad release, auto-rollback, users affected | – |

All use the session kit, work in articles (goal mode is inert there) and were smoke-tested in headless Chromium (no page errors; goal outcomes reported).

## Labs

Every compile lab was checked locally: **the starter fails at least one case per graded step and the reference solution passes every case**, including hidden ones. Expected outputs were generated from the reference solution and spot-checked by hand. Before publishing, still run `npm run labs:ci` with `JUDGE0_URL` set, and try `sd1-typeahead` (DOM checks) and `sd1-latency-detective` (terminal) in the app. Judge0's Python must have `hashlib`/`hmac` (stdlib); no lab needs `sqlite3` in Python.

## How to import

```bash
npm run seed            # creates both courses (published), the 23 labs and 14 animations
# already seeded and only want new/updated sessions:
npm run seed -- --sync-sessions
```

The new seeded generators in `src/lib/labs/challenges.ts` need a redeploy before `sd1-latency-detective` can be saved in Studio.

---

## Videos: what to record

The platform has no separate video item. Each video is a `::video[Title]()` line at the top of an article. Until a URL is pasted between the `()` and the course is re-seeded, learners see a "🎬 Video coming soon" card. **The titles below match those lines exactly.**

**Format** (from `concept-lab-videos.md`): an animated scene-by-scene explainer built on the arc **problem → fix → the next problem the fix creates**, with a 3D isometric view and a 2D diagram view, colour-coded tags (🟥 Problem · 🟩 Fix/result · 🟨 Idea · 🟦 Question), narration, a transcript and concept notes. Aim for **5–8 minutes** and **4–6 scenes**. End each video on the "next problem" so it hands off to the article. Use the same food-delivery app throughout so the two courses feel like one story.

### Level 1

**V1. What System Design Is, and How This Course Works** → `foundations/01-welcome.md` (3–4 min)
- 🟥 A weekend project goes viral and falls over. 🟩 System design = boxes + rules + numbers. 🟨 The course rhythm: problem → fix → next problem.
- Scenes: one server melting · the building-block map assembling box by box · how a lesson works (video → article → lab → practice → quiz) · the two habits ("what if it fails?", "put numbers on it").
- Mention Level 2 at the end.

**V2. Scaling: From One Server to Many** → `02-scaling.md` (confirmed first episode: "Scaling")
- 🟥 One server can't keep up. 🟩 Scale up (bigger griddle), then out behind a load balancer (more counters). 🟥 Next: sessions in memory break; SPOF.
- Scenes: CPU at 100% and the p99 rising · scale up hits the ceiling and the price curve · scale out with a load balancer · a server dies and users are logged out → stateless + Redis sessions · nines table (99.9 → 99.99).
- Cover latency vs throughput, p50/p99, SLI/SLO/SLA, SPOF.

**V3. Networking: The Path of a Request** → `04-request-path.md`
- 🟥 "Why is the app slow in Patna but not Bengaluru?" 🟩 Follow the hops; CDN + connection reuse. 🟥 Next: retries create duplicate orders → idempotency (article 05).
- Scenes: letter analogy (DNS phone book, TCP registered post, UDP postcard, TLS envelope) · the 9 hops with a latency bar filling · a static image served by the CDN edge · HTTP/1.1 vs 2 vs 3 in one shot · the duplicate-order cliffhanger.

**V4. Load Balancing: Sharing the Work** → `06-load-balancing.md`
- 🟥 Traffic piles onto one server; a dead server still gets requests. 🟩 LB algorithms + health checks. 🟥 Next: the LB itself is a SPOF; deploys cut requests → standby LB, draining.
- Scenes: bank-guard analogy · round robin with slow requests piling up · least connections · crash + health checks eject (show the "least connections loves a dead server" trap) · L4 vs L7 split screen · draining during a deploy.

**V5. Caching and CDNs** → `07-caching.md`
- 🟥 The database is slow and overloaded by repeated reads. 🟩 Cache-aside in Redis + CDN. 🟥 Next: stale prices, stampedes, hot keys.
- Scenes: kitchen-counter analogy · cache-aside flow (hit 1 ms vs miss 30 ms) · hit rate → 20× fewer DB reads · a price change served stale → delete on write · a stampede at expiry → single-flight + jitter · CDN with hashed filenames.

**V6. Databases: Choosing and Scaling** → `08-choosing-a-database.md`
- 🟥 One database can't handle the reads, writes and size. 🟩 Indexes → pooling → replicas → shards. 🟥 Next: replication lag, hot shards, cross-shard joins.
- Scenes: library analogy (catalogue = index, photocopies = replicas, branches = shards) · the database family tree by access pattern · an index turning a scan into a seek · replicas and the "I saved my name but it shows the old one" moment → read-your-writes · sharding by user_id and a hot shard.

**V7. Queues: Do It Later, Do It Reliably** → `10-queues.md`
- 🟥 Slow side effects block ordering; spikes overload workers. 🟩 A queue between producers and workers. 🟥 Next: duplicates and poison messages → idempotency, DLQ, outbox.
- Scenes: kitchen ticket-rail analogy · dinner rush absorbed as queue depth · a worker crashes before ack → a duplicate receipt → idempotent consumer · a poison message blocks a worker → DLQ · queue vs pub/sub vs log.

**V8. Storage and Search** → `11-storage-and-search.md`
- 🟥 Photos bloat the database; `LIKE '%biryani%'` is slow. 🟩 Object storage + presigned URLs; an inverted index fed by CDC. 🟥 Next: index drift, bandwidth bills, leaked files.
- Scenes: warehouse + index-card analogy · the presigned upload flow (bytes never touch app servers) · building an inverted index from three menus · dual writes drifting vs CDC · typeahead: debounce + per-prefix cache.

**V9. Security: Who Are You, and What May You Do?** → `12-security-basics.md`
- 🟥 Anyone can call the API and read others' orders. 🟩 AuthN (sessions/JWT) + AuthZ (ownership) + encryption. 🟥 Next: stolen tokens, IDOR, injection.
- Scenes: office building analogy (reception, badge, floors, expiry) · a JWT decoded: readable but tamper-proof · 401 vs 403 · the IDOR attack (/orders/48213 → 48214) blocked by an ownership check · the OWASP quick tour (SQLi, XSS, CSRF).

**V10. Resilience Basics: Rate Limits, Timeouts and Retries** → `13-rate-limits-retries.md`
- 🟥 A scraper and a slow payment provider. 🟩 Token bucket; timeouts; backoff + jitter; circuit breaker. 🟥 Next: retries multiply across layers (sets up Level 2).
- Scenes: fuse-box analogy · token bucket filling and draining, burst vs scraper, 429 + Retry-After · a hung dependency eats all threads → timeouts · synchronised retries vs jittered · breaker state machine.

**V11. Observability and Safe Deploys** → `14-observability-deploys.md`
- 🟥 "It's slow, and we don't know why"; deploys are scary. 🟩 Metrics, logs, traces; canaries. 🟥 Next: alert fatigue → symptom alerts and SLOs.
- Scenes: car-dashboard analogy · golden signals dashboard · one trace across five services finds the slow hop · computing p95 from a sorted list (ties into the terminal lab) · big-bang vs canary with auto-rollback · expand-and-contract migration.

**V12. Your First Design: A URL Shortener** → `16-design-url-shortener.md`
- 🟥 "Design bit.ly" in 45 minutes. 🟩 Walk all seven steps. 🟥 Next: viral links (hot keys) and abuse.
- Scenes: requirements written live · the estimates on a whiteboard · base62 counter animation (100000 → q0U) · 301 vs 302 · the high-level diagram with the hot read path highlighted · failure round (Redis down, viral link, alias collision).

### Level 2

**V1. How Senior Engineers Think About Systems** → `advanced/01-welcome.md` (3–4 min)
- 🟥 The same diagram scored as "junior" and "senior". 🟩 Numbers, failure modes and trade-offs on every box. Scenes: four side-by-side answer comparisons · the course map · meet the running example (20M DAU, 400 orders/s, 40k GPS/s).

**V2. CAP, PACELC and the Consistency Spectrum** → `02-cap-pacelc.md`
- 🟥 A partition splits three nodes. 🟩 Choose CP or AP per feature. 🟥 Next: even without partitions, latency vs consistency (PACELC).
- Scenes: the cable cut in 3D · CP side refusing writes · AP sides diverging, then last-write-wins losing a write on heal · the consistency ladder (linearizable → eventual) · per-feature table (wallet CP, ratings AP).

**V3. Partitioning and Consistent Hashing** → `04-consistent-hashing.md`
- 🟥 4 → 5 cache nodes with `% N`: 80% misses, the DB melts. 🟩 Hash ring + virtual nodes. 🟥 Next: hot keys the ring can't fix.
- Scenes: modulo reshuffle animation · the ring with keys walking clockwise · adding a node steals one arc · uneven arcs → 150 virtual nodes · a celebrity key → salting / local cache.

**V4. Replication, Quorums and Consensus** → `06-quorums-consensus.md`
- 🟥 Replicas disagree; the leader disappears. 🟩 R + W > N; Raft elections. 🟥 Next: zombie leaders → fencing tokens.
- Scenes: family-chat analogy · quorum overlap diagram (N=3, W=2, R=2) and a stale read with R=W=1 · read repair · a Raft election with terms and votes · split brain prevented by majority · a GC-paused leader stopped by a fencing token.

**V5. Distributed Transactions: 2PC, Sagas and the Outbox** → `08-distributed-transactions.md`
- 🟥 Paid but no order. 🟩 Saga with compensations + transactional outbox. 🟥 Next: everything is retried → idempotency and locks.
- Scenes: four services, four databases · 2PC blocking when the coordinator dies · the saga running forward, then failing at the restaurant and compensating backwards · orchestration vs choreography · the dual-write crash → the outbox relay.

**V6. Streams and Event-Driven Systems** → `10-logs-and-streams.md`
- 🟥 Many teams need order events, in order, with replay. 🟩 A partitioned log keyed by order id, with consumer groups. 🟥 Next: celebrities and fan-out.
- Scenes: queue vs log side by side · keys landing in partitions; ordering per key · consumer groups and idle consumers · lag growing during a rush · the celebrity post → fan-out on write vs read vs hybrid.

**V7. Architecture: From Monolith to Microservices** → `12-architecture.md`
- 🟥 One codebase slows 200 engineers. 🟩 Services split by capability, each owning its data. 🟥 Next: the distributed monolith and cascading failures.
- Scenes: kitchen stations analogy · modular monolith with seams · strangler fig routing one capability at a time · smells (shared DB, lock-step deploys, chatty calls) · a slow service dragging checkout down (hands off to V8).

**V8. Resilience Engineering: Stopping Failures from Spreading** → `13-resilience-patterns.md`
- 🟥 A 10-second DB outage becomes an hour-long one. 🟩 One retry layer, jitter, budgets, breakers, bulkheads, shedding. 🟥 Next: whole-region loss → DR.
- Scenes: retries multiplying up four layers (3⁴ = 81) · metastable failure: load stays above capacity after recovery · each fix applied in turn on the chart · bulkhead compartments · load shedding drops recommendations, keeps checkout · RPO/RTO teaser.

**V9. Data at Scale: Caches, Isolation and Double Booking** → `15-caching-at-scale.md`
- 🟥 Two fans, one seat; a hot key melts Redis. 🟩 Conditional updates, holds with expiry, single-flight, local caches. 🟥 Next: concurrency anomalies you can't see in tests.
- Scenes: a stampede in slow motion → single-flight · a hot key → local cache + replication · the lost-update race with two transactions · isolation level ladder and write skew · seat hold → pay → sold, with the unique constraint as the last guard.

**V10. Geo-Indexing and Search Pipelines** → `17-geo-and-search.md`
- 🟥 "Riders within 2 km" across 160k moving riders. 🟩 Cells + 8 neighbours + distance filter; Redis with TTLs. 🟥 Next: memory for "have I seen this?" at 5 billion items → Bloom filters.
- Scenes: scanning everyone (too slow) · my-cell-only missing a rider across the border · the 3 × 3 search · geohash vs H3 hexagons · CDC → Kafka → Elasticsearch with an alias swap · Bloom filter bits filling up.

**V11. Security at Scale: Tokens, Zero Trust and Webhooks** → `19-security-at-scale.md`
- 🟥 A stolen refresh token; a compromised pod; a fake "payment captured". 🟩 Code + PKCE, rotation with reuse detection, mTLS, HMAC webhooks. 🟥 Next: how do we know it's all working → SLOs.
- Scenes: the OAuth code + PKCE dance · refresh rotation, then a thief replays an old token → family revoked · lateral movement blocked by mTLS identities · a webhook rejected (bad signature), then a replay rejected (old timestamp) · envelope encryption with KMS.

**V12. Operating at Scale: SLOs, Burn Rates and Canaries** → `20-operating-at-scale.md`
- 🟥 Pages at 3 a.m. for nothing, and a real outage missed. 🟩 User-centric SLIs, multi-window burn-rate alerts, automated canary analysis. 🟥 Next: put it all together (case study).
- Scenes: error budget as a fuel gauge · burn rate 1 vs 14.4 · long + short windows deciding page / no page · canary vs concurrent baseline → auto-rollback · expand-contract migration · incident roles.

**V13. Case Study: One Food-Delivery Order** → `22-case-study.md` (8–10 min)
- Follow order #HYD-48213 (chicken dum biryani, ₹349, UPI, Friday 8 pm, Hyderabad) through all 12 chapters, with one failure drill per chapter in the 🟥 → 🟩 style: zone outage, retry with idempotency key, leaky pod ejected, menu-key stampede, lagging replica, restaurant timeout refund, slow SMS provider, offers timeout fallback, region failover, closed-restaurant search, IDOR attempt, canary rollback.
- End on the capstone lab hand-off.

### Recording checklist (per video)
- [ ] Title matches the `::video[...]` line exactly.
- [ ] Arc: problem → fix → next problem, with the colour tags.
- [ ] Uses the same numbers as the article (e.g. 95% hits → 20× fewer reads).
- [ ] Transcript and concept notes exported.
- [ ] Upload (YouTube, Vimeo, Bunny or MP4), paste the URL into `()`, then re-seed or edit the article in Studio.
