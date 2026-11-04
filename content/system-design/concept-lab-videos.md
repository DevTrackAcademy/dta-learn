# Concept Lab — Videos (Episodes)

> Source: https://system-one-kappa.vercel.app/ · Captured 4 Nov 2026
>
> **Capture note:** the episode player, scene list, glossary and transcripts are loaded by JavaScript after the page opens, so they could not be read in this capture (the browser tools weren't reachable from this session). What's below is what the page exposes directly — player format, episode count, first episode — plus each episode's expected content, mapped from the matching field-manual topic. Items marked *(mapped)* should be checked against the live player.

## 1. The video format

The "videos" are **not recorded video files** — they're **animated, interactive scene-by-scene explainers** rendered in the browser.

| Feature | Details |
|---|---|
| Story arc | Each episode: **a problem → the fix → the next problem the fix creates** |
| Scenes | An episode is split into numbered scenes (e.g. "1 / 1 Scene in this episode") |
| Views | **3D isometric** or **2D diagram** — switchable |
| Visual legend | Colour-coded elements: **Problem**, **Fix / result**, **Idea**, **Question** |
| Controls | ▶ Play · ⏮ Back · Next ⏭ · ↺ Restart · Speed (1×, adjustable) · 🔈 Voice on/off (narration) |
| Text | **Transcript** panel and **Concept notes** panel for each episode |
| Progress | Episode progress %, episodes finished / to go, activity ring |
| Count | 12 core episodes; site metadata says 25 explainers in total (core + "Additional topics") |

## 2. Core episodes

| # | Episode | Opening problem | The fix | The next problem it creates | Read with |
|---|---|---|---|---|---|
| 01 | **Scaling** (confirmed first episode) | One server can't keep up with growing traffic | Scale up, then scale out behind a load balancer | Servers must be stateless; sessions and single points of failure become issues | Manual #t1 · Case #c1 |
| 02 | Networking & APIs *(mapped)* | Clients need to find and talk to the service reliably | DNS, CDN, API gateway; the right API style per interaction | Retries cause duplicates → idempotency keys; live updates need WebSockets/SSE | #t2 · #c2 |
| 03 | Load balancing *(mapped)* | Traffic piles onto one server; dead servers still get requests | LB with algorithms + health checks | The LB is itself a SPOF; deploys drop connections → standby LB, draining | #t3 · #c3 |
| 04 | Caching & CDNs *(mapped)* | Database is slow and overloaded by repeated reads | Cache-aside in Redis + CDN | Stale data, stampedes, hot keys | #t4 · #c4 |
| 05 | Databases *(mapped)* | One database can't handle reads/writes/size | Indexes → replicas → sharding | Replication lag, hot shards, cross-shard joins | #t5 · #c5 |
| 06 | Consistency & distributed systems *(mapped)* | Data lives on many machines and disagrees | Quorums, consensus, sagas | Split brain, partial failures → compensations, fencing tokens | #t6 · #c6 |
| 07 | Queues & streams *(mapped)* | Slow side-effects block the request; spikes overload workers | Put work on a queue / Kafka topic | Duplicates, poison messages, lag → idempotency, DLQ, outbox | #t7 · #c7 |
| 08 | Architecture *(mapped)* | One codebase slows a growing team | Split into services owning their data | Distributed monolith, cascading failures, tracing | #t8 · #c8 |
| 09 | Resilience *(mapped)* | Abuse, spikes and failing dependencies | Rate limiting, circuit breakers, backoff, load shedding | Retry storms, region outages → retry budgets, DR | #t9 · #c9 |
| 10 | Storage & search *(mapped)* | Big files and text search don't fit in the DB | Object storage + presigned URLs; inverted index via CDC | Index drift, bandwidth cost, leaked files | #t10 · #c10 |
| 11 | Security *(mapped)* | Anyone can call the API or read others' data | AuthN (sessions/JWT/OIDC) + AuthZ + encryption | Stolen tokens, IDOR, injection → short expiry, ownership checks | #t11 · #c11 |
| 12 | Observability & deployment *(mapped)* | You can't see why it's slow or broken; deploys are risky | Metrics, logs, traces; canary deploys | Alert fatigue → SLO burn-rate alerts, error budgets | #t12 · #c12 |

## 3. Additional topics

The sidebar has an **"Additional topics"** section holding the explainers beyond the core 12 (25 total per the site's description). Their titles weren't exposed without running the page's scripts. Likely candidates, based on topics the manual covers in depth, include consistent hashing, CAP/PACELC, rate-limiter algorithms, sagas/outbox, CRDTs, Bloom filters/HyperLogLog, and geo-indexing — but treat this as unconfirmed.

## 4. How to use the videos

1. Watch with **Voice on** at 1×; switch to **2D diagram** view on a second pass to sketch the architecture.
2. Pause at each **Problem** marker and predict the fix before playing on.
3. Read the **Transcript** and **Concept notes**, then the matching manual topic the same day.
4. After the episode, answer its Beginner / Intermediate / Senior questions from the manual aloud.

## 5. To complete this file

Open the site, then for each episode record: exact title, scene count and scene titles, duration, and a short summary of the transcript; also list the Additional-topics titles and glossary terms. Running the page in a browser (or sharing the site's source repo, if it's yours) would let all of this be filled in precisely.
