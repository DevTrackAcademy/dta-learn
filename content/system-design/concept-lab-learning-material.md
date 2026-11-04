# Concept Lab — Learning Material (Study Notes)

> Source: https://system-one-kappa.vercel.app/ (pages: Overview, `/manual`, `/case-study`)
> Captured: 4 Nov 2026. These are structured study notes written from the site's content, not a verbatim copy.
> Subject: **System design** — 12 core building blocks, an interview playbook, and an end-to-end case study.

---

## Contents

- [Part A — Field Manual (12 topics)](#part-a--field-manual)
  - [01 Scalability & core trade-offs](#01-scalability--core-trade-offs)
  - [02 Networking & APIs](#02-networking--apis)
  - [03 Load balancing](#03-load-balancing)
  - [04 Caching & CDNs](#04-caching--cdns)
  - [05 Databases](#05-databases)
  - [06 Consistency & distributed systems](#06-consistency--distributed-systems)
  - [07 Queues & streams](#07-queues--streams)
  - [08 Architecture](#08-architecture)
  - [09 Resilience](#09-resilience)
  - [10 Storage & search](#10-storage--search)
  - [11 Security](#11-security)
  - [12 Observability & deployment](#12-observability--deployment)
- [Part B — Interview Playbook](#part-b--interview-playbook)
- [Part C — Case Study: one food-delivery order](#part-c--case-study-one-food-delivery-order)
- [Appendix — Numbers cheat sheet](#appendix--numbers-cheat-sheet)

Every manual topic follows the same template: **analogy → diagram → concepts/options → tools → failure modes & fixes → interview questions by level → one-line interview takeaway.**

---

# Part A — Field Manual

## 01 Scalability & core trade-offs

**Analogy:** a street-food stall. A bigger griddle = vertical scaling; more counters and cooks = horizontal scaling (which needs someone directing customers to the shortest line).

**Diagram:** one small server → one big server (vertical) vs. a load balancer in front of three identical servers (horizontal). Horizontal only works if servers are **stateless**.

**Vocabulary to own:** latency, throughput (QPS), availability, SLI / SLO / SLA, single point of failure (SPOF), stateless vs stateful, p50 vs p99.

**Trade-offs**
| Option | Pros | Cons |
|---|---|---|
| Vertical scaling | Simple, no code change | Hardware ceiling, single point of failure |
| Horizontal scaling | Scales much further, redundant | Needs stateless services, more moving parts |

- **CAP:** during a network partition you choose consistency (CP) or availability (AP).
- **PACELC:** even without a partition, you trade latency vs consistency.

**Failure modes → fixes**
- A server dies → run ≥2 of everything across ≥2 availability zones.
- Traffic spike (e.g. a big sale day) → autoscaling, pre-warming, caching, queueing writes, rate limits.
- Sessions lost when a server dies → keep servers stateless; sessions in Redis or signed JWTs.
- Whole region down → multi-region, DNS failover, cross-region replication.

**Rules of thumb**
- 1 day ≈ 86,400 s ≈ 10⁵ s → average QPS ≈ daily requests ÷ 10⁵; peak ≈ 2–3× average.
- 99.9% ≈ 8.7 h downtime/year; 99.99% ≈ 52 min/year. Availabilities of components in series **multiply**.
- RAM ~100 ns; SSD ~100 µs; same-DC round trip ~0.5 ms; India↔US ~150–250 ms.
- A simple app server ≈ 1k–10k QPS; one Postgres/MySQL box ≈ 5k–20k QPS.
- Storage/year = users × items/day × item size × 365.
- Worked example: 50M DAU × 20 req ≈ 10k avg QPS, ~30k peak → at ~2k QPS/server ≈ 15 servers, provision ~25.

**Interview questions**
- *Beginner:* When do you scale up vs out?
- *Intermediate:* Should payments be CP or AP? What about a news feed? How many servers for 50M DAU?
- *Senior:* What does it take to go from three nines to four nines?

---

## 02 Networking & APIs

**Analogy:** sending a letter — DNS is the phone book, TCP is registered post, UDP is a postcard, HTTP is the language of the letter, TLS is a sealed envelope.

**Request path (5 hops):** client → DNS (name → IP) → CDN edge (static assets) → API gateway (auth, rate limits) → app service → database.
HTTPS = HTTP + TLS over TCP; HTTP/3 runs over QUIC (UDP). UDP suits video and games.

**API styles — when to use**
| Style | Use it for |
|---|---|
| REST | Default for public & CRUD APIs |
| GraphQL | Many screens needing different fields; mobile bandwidth |
| gRPC | Fast, typed internal service-to-service calls (HTTP/2, binary) |
| WebSocket | Two-way, long-lived: chat, live tracking, collaboration |
| Server-Sent Events | One-way server push: live scores, LLM token streaming |
| Long polling | Fallback when WebSockets are blocked |
| Webhooks | Cross-company event callbacks (e.g. payment captured) |

**Good API design:** resource nouns not verbs · cursor pagination for feeds (offsets break on inserts) · idempotency keys · versioning (path or header) · correct status codes (200, 201, 400, 401, 403, 404, 409, 429, 500, 503).

**Tools:** Route 53, Cloudflare DNS · Kong, AWS API Gateway, Apigee, Envoy · Nginx, HAProxy, Traefik · Express, FastAPI, Spring Boot, NestJS, Go net/http · Apollo, Hasura · Socket.IO, Pusher, Ably · OpenAPI, Protobuf.

**Failure modes → fixes**
- Client retries a payment and is charged twice → idempotency key stored ~24 h, return the first result.
- A mobile screen needs 30 calls → backend-for-frontend or GraphQL aggregation; HTTP/2 multiplexing.
- 1M open WebSockets swamp app servers → dedicated connection servers, sticky routing, Redis pub/sub fan-out.

**Interview questions**
- *Beginner:* What happens when you type a URL and hit Enter (name the protocol at each hop)?
- *Intermediate:* Build live delivery tracking — WebSocket/SSE vs polling (GPS every 3–5 s)?
- *Senior:* REST vs gRPC for internal services?

---

## 03 Load balancing

**Analogy:** a bank guard sending each customer to the shortest queue and skipping counters whose clerk is on break.

**Diagram:** users → load balancer (least-connections) → 3 app servers; one fails its health check and is pulled; a standby LB waits behind the active one.

**L4 vs L7**
- **L4:** sees IP + port only; very fast; TCP, databases, game servers.
- **L7:** reads paths, headers, cookies; terminates TLS; enables A/B routing.

**Algorithms**
| Algorithm | Best when |
|---|---|
| Round robin | Requests are uniform |
| Weighted round robin | Servers differ in size |
| Least connections | Request durations vary |
| IP hash / sticky | Needed for WebSockets; otherwise avoid |
| Consistent hashing | Cache/shard routing — adding a node moves only ~1/N keys |

**Tools:** AWS ALB (L7), NLB (L4), GCP Cloud LB, Azure Front Door, Nginx, HAProxy, Envoy, Kubernetes Service/Ingress, Cloudflare LB, keepalived.

**Failure modes → fixes**
- Dead server still receives traffic → active health checks (`/health` every ~5 s, eject after 2–3 failures) + passive error-rate ejection.
- LB itself dies → active-passive pair with floating IP, or managed multi-AZ LB.
- Deploy kills in-flight requests → connection draining (~30 s).
- Sticky sessions overload one node → external session store.
- New node gets flooded while cold → slow start (ramp weight).

**Numbers:** `hash % N` going 4→5 servers remaps ~80% of keys; consistent hashing ~1/N; use ~100–200 virtual nodes per server.

**Interview questions**
- *Beginner:* Why do we need a load balancer?
- *Intermediate:* Explain consistent hashing and why it matters.
- *Senior:* Route users globally (GeoDNS/anycast → zone L7 → pod-level).

---

## 04 Caching & CDNs

**Analogy:** keeping everyday spices on the counter instead of walking to the storeroom; refill when they run out or go stale.

**Diagram (cache-aside / lazy loading):** app → Redis (~1 ms) → on miss, DB (~10–50 ms) → write back to cache with a TTL (e.g. 10 min). A 95% hit rate cuts DB reads ~20× and latency from ~30 ms to ~1 ms; the cost is staleness up to the TTL.

**Cache layers:** browser → CDN edge → gateway/reverse proxy → distributed app cache → DB buffer pool.

**Write strategies**
| Strategy | How | Use when |
|---|---|---|
| Cache-aside | App reads cache, loads DB on miss; delete key on write | Default for read-heavy data |
| Read-through | Cache library loads on miss | Simpler app code |
| Write-through | Write cache + DB together | Data read right after write; slower writes |
| Write-back | Write cache, flush later | Counters/likes; risk of loss |
| Write-around | Write DB only | Data rarely re-read |

**Tools:** Redis (ElastiCache, Upstash), Memcached, Cloudflare, Akamai, CloudFront, Fastly, Varnish, in-process (Caffeine, lru-cache), frontend (Next.js ISR, React Query, SWR).

**Failure modes → fixes**
- Stale data → delete on write, short TTLs, change-event invalidation.
- **Stampede** (hot key expires, everyone hits DB) → single-flight lock, refresh-ahead, TTL jitter.
- **Hot key** → replicate key (`key#1..#10`), in-process cache in front.
- **Penetration** (lookups for IDs that don't exist) → cache "not found" briefly, Bloom filter.
- Cold cache after restart → replicas + failover, warm-up, throttle DB.
- Cache full → LRU (default) or LFU; TTL on everything.

**Sizing:** 80/20 rule. 10M products × 2 KB = 20 GB; hot 20% ≈ 4 GB → one 8–16 GB Redis + replica.

**Interview questions**
- *Beginner:* What would you cache on an e-commerce site — and what must never be cached?
- *Intermediate:* Why delete the key on update instead of updating it? How do you size a cache?
- *Senior:* How does a CDN learn content changed (TTL, purge API, hashed filenames)?

---

## 05 Databases

**Analogy:** a library — index = catalogue, replication = photocopies of the catalogue, sharding = branches split by author surname.

**Diagrams:** primary (writes) → async read replicas (ms lag); shard router `hash(user_id) % 3` → 3 shards each with replicas.
**Scaling path:** single DB → indexes → cache → read replicas → partitioning → sharding.

**Choosing a database**
| Type | Examples | Typical use |
|---|---|---|
| Relational | PostgreSQL, MySQL, Aurora | Payments, orders, ledgers |
| Key-value | Redis, DynamoDB, etcd | Carts, sessions, config |
| Document | MongoDB, Firestore | Catalogs, flexible records |
| Wide-column | Cassandra, ScyllaDB, Bigtable | Huge write-heavy data (messages, history) |
| Graph | Neo4j, Neptune | Connections, fraud |
| Time-series | TimescaleDB, InfluxDB, Prometheus | Metrics, IoT |
| Search | Elasticsearch, OpenSearch, Typesense | Product/log search |
| Vector | pgvector, Pinecone, Qdrant | Semantic search, RAG |

**Core concepts:** ACID · B-tree indexes (faster reads, slightly slower writes) · composite index column order matters · B-tree (read-optimized) vs LSM-tree (write-optimized) · normalize vs denormalize · connection pooling (PgBouncer, RDS Proxy) — a DB handles only a few hundred connections.

**Sharding strategies:** hash (even, but range queries hard) · range (easy ranges, hot spots) · geo (latency, data residency) · directory (lookup table that must be HA). Pick a shard key that is most-filtered, high-cardinality, and evenly loaded. Tools: Vitess, Citus.

**Failure modes → fixes**
- Replication lag (user can't see their own write) → read-your-writes from primary for a short window.
- Primary dies → automatic failover (Multi-AZ, Patroni), sync replica in another zone.
- Slow queries → indexes, `EXPLAIN`, no `SELECT *`, fix N+1, archive, date partitioning.
- Hot shard → better key, split big tenants, salting.
- Cross-shard joins → shard by join key, denormalize, separate read model.
- Accidental deletes → point-in-time recovery, tested restores, soft deletes, delayed replica.

**Interview questions**
- *Beginner:* SQL or NoSQL for a URL shortener?
- *Intermediate:* Prevent double-booking a seat (row locks, optimistic locking with version column, temporary Redis hold).
- *Senior:* Isolation levels and the anomalies each prevents; shard a chat app's messages (by conversation, time-sortable IDs).

---

## 06 Consistency & distributed systems

**Analogy:** a family group chat picking dinner — strong = wait for everyone; eventual = order now, sort it out later; quorum = majority wins; leader = one person decides.

**Diagrams:** quorum write N=3, W=2 with reads at R=2 (overlap guarantees freshness); a **saga** — create order ✓ → charge ✓ → reserve stock ✗ → compensate (refund, cancel), no global lock.

**Consistency spectrum:** linearizable → sequential/causal → read-your-writes → monotonic reads → eventual.

**Key mechanisms**
- **Consensus** (Raft, Paxos) and leader election with leases.
- **Two-phase commit** — strong but slow, blocks if the coordinator dies; rare across microservices.
- **Saga** — local transactions + compensations; orchestrated (Temporal) or choreographed (events).
- **Transactional outbox** — write the event in the same DB transaction; a relay publishes it.
- **Distributed locks** — Redis `SET NX PX`/Redlock, etcd/ZooKeeper leases, **fencing tokens**.
- **Clocks** — Lamport, vector, hybrid logical clocks; Snowflake IDs.
- **Gossip & heartbeats** (Cassandra, Consul).

**Tools:** etcd, ZooKeeper, Consul · Temporal, Step Functions, Cadence, Camunda · CockroachDB, Spanner, YugabyteDB, TiDB · Cassandra, DynamoDB · Redisson · Yjs, Automerge (CRDTs).

**Failure modes → fixes**
- Split brain → majority quorum, leases, fencing tokens.
- Paid but no order → saga + outbox.
- Duplicate processing on retry → idempotent handlers (processed-ID table, upserts, unique constraints).
- Lock holder pauses (GC) past expiry → fencing tokens reject stale writes.
- Clock skew → sequence numbers, logical clocks, single sequencer.

**Rules:** R + W > N ⇒ reads see the latest write · majority = ⌊N/2⌋+1 · 3 nodes tolerate 1 failure, 4 still only 1, 5 tolerate 2.

**Interview questions**
- *Beginner:* What is eventual consistency — one acceptable and one unacceptable example?
- *Intermediate:* Why odd-sized Raft clusters?
- *Senior:* Consistency across microservices without 2PC? How do collaborative editors handle simultaneous typing (OT / CRDTs)?

---

## 07 Queues & streams

**Analogy:** a restaurant order-ticket rail — waiters clip tickets, cooks pull them at their own pace, so spikes wait instead of being dropped.

**Diagram:** order & payment services (producers) → Kafka topic partitioned by order ID (~7-day retention) → consumer groups (email workers, analytics) → dead-letter queue after 3 failed retries.

**Concepts:** queue (each job to one worker) vs log/stream (replayable, many consumer groups) vs pub/sub (broadcast). Ordering is guaranteed only within a partition; parallelism is capped by partition count. Prefer **at-least-once + idempotent consumers** over chasing exactly-once.

**Tools:** Kafka (Confluent, MSK, Redpanda), RabbitMQ, SQS/SNS, Google Pub/Sub, Azure Service Bus, BullMQ, Celery, Sidekiq, Inngest, Trigger.dev, Flink, Kafka Streams, Spark Streaming, Debezium.

**Failure modes → fixes**
- Worker crashes mid-job → ack only after success; visibility timeout.
- Duplicates → idempotent consumers, dedupe table, upserts.
- Poison message blocks the queue → backoff retries → DLQ + alert.
- DB commit OK but publish fails → transactional outbox.
- Consumer lag → monitor lag, add partitions/consumers, autoscale.
- Producer flood → bounded queues, rate limits, back-pressure.

**Interview questions**
- *Beginner:* Why put a queue between upload and video encoding?
- *Intermediate:* Kafka vs RabbitMQ — and when is SQS enough?
- *Senior:* Notify 10M followers; how do celebrity accounts change the fan-out design?

---

## 08 Architecture

**Analogy:** a kitchen — a monolith is one chef doing everything; microservices are stations with their own cooks and pantries.

**Diagram:** monolith (users/orders/payments modules on one DB) vs client → API gateway → 3 services each with its own Postgres, connected by a Kafka event bus.

**Patterns:** monolith · modular monolith · microservices · serverless · event-driven · CQRS · event sourcing · backend-for-frontend. Each buys something and costs something (ops overhead, cold starts, eventual consistency, sync complexity).

**Tools:** Docker, Kubernetes (EKS/GKE/AKS), ECS, Nomad · Istio, Linkerd · Consul, Eureka · Lambda, Cloudflare Workers, Vercel/Supabase functions · Terraform, Pulumi, CDK.

**Failure modes → fixes**
- "Distributed monolith" → split by business capability, data owned per service, versioned APIs.
- Cascading slowness → timeouts, circuit breakers, bulkheads, async calls.
- Untraceable failures → distributed tracing with propagated trace ID.
- Shared-DB coupling → database per service.
- Serverless cold starts → provisioned concurrency, smaller bundles, edge runtimes.

**Rule of thumb:** small teams start with a modular monolith; split only when team size, scale, or deploy speed demands it. Migrate with the **strangler fig** pattern.

**Interview questions**
- *Beginner:* Monolith or microservices for a new startup?
- *Intermediate:* How do you split a monolith safely?
- *Senior:* When does CQRS pay off and what does it cost?

---

## 09 Resilience

**Analogy:** a home fuse box — the rate limiter caps how much one appliance can draw; the circuit breaker trips to isolate a fault and tries again later.

**Diagrams:** token bucket (capacity, refill rate, allowed vs 429, per-key state in Redis); circuit-breaker state machine **Closed → Open → Half-Open → Closed**.

**Rate-limiting algorithms**
| Algorithm | Behaviour |
|---|---|
| Token bucket | Allows bursts up to capacity (AWS, Stripe style) |
| Leaky bucket | Smooth, constant output |
| Fixed window | Simple; spikes at window boundaries |
| Sliding window | Fairer; more memory |

Decide **fail-open vs fail-closed** if the limiter's store is down.

**Toolkit:** timeouts, retries with exponential backoff + jitter, retry budgets, circuit breakers, bulkheads, load shedding, fallbacks, DR.
**Tools:** Redis + Lua, Upstash Ratelimit, Kong, Nginx `limit_req`, Envoy, Cloudflare · Resilience4j, Polly, opossum, Hystrix · AWS Shield/WAF · Chaos Monkey, Gremlin, AWS FIS, LitmusChaos · AWS Backup, pgBackRest, Velero.

**Failure modes → fixes**
- Retry storms → backoff + jitter, retry budgets, breakers.
- Third-party outage → breaker, fallback provider, queued retries.
- Bot abuse → per-IP/per-account limits, CAPTCHA, WAF.
- Region outage → multi-region + DNS failover + game days.
- Backups never tested → scheduled restore drills, measured RTO.

**Numbers:** bucket capacity 20, refill 10/s · breaker opens at 50% errors over 10 s, half-open after 30 s · backoff ~100/200/400 ms + jitter · retry budget ~10% · 3 retries × 4 layers = up to 81 calls · RPO = tolerable data loss, RTO = tolerable downtime · respond 429 + `Retry-After`.

**Interview questions**
- *Beginner:* Why rate limit?
- *Intermediate:* Design a distributed rate limiter — what if Redis is down?
- *Senior:* How do retries make outages worse, and how do you stop it?

---

## 10 Storage & search

**Analogy:** a warehouse for big files plus an index-card box — the DB keeps the slip pointing to the file; a search index is like the index at the back of a book.

**Diagrams:** client gets a **presigned URL** → uploads straight to object storage → served via CDN. Primary DB → CDC (Debezium) → Kafka → Elasticsearch inverted index → search API.

**Storage types:** object (S3, R2, GCS, MinIO) vs block (EBS) vs file (EFS); warehouses (Snowflake, BigQuery, ClickHouse, Redshift).
**Search:** inverted index; Elasticsearch/OpenSearch vs hosted (Algolia, Typesense, Meilisearch) vs in-DB (Postgres FTS, pg_trgm); keyword vs semantic (pgvector) vs hybrid.
**Data structures interviewers love:** Bloom filter (e.g. malicious-URL check), HyperLogLog (unique counts in ~12 KB), geohash / H3 cells, tries for typeahead.
**Media:** FFmpeg, MediaConvert, Mux, Cloudinary, imgproxy.

**Failure modes → fixes**
- Big uploads choke app servers → presigned URLs, multipart/resumable uploads (5–100 MB parts).
- Search index drifts from DB → CDC instead of dual writes, periodic reindex with alias swap.
- Bandwidth bills → CDN, resizing, modern formats, long cache headers.
- Private files leaked → private buckets, short-lived signed URLs, policy audits.

**Numbers:** S3 durability "11 nines" · typeahead debounce ~150 ms · geo search checks your cell + 8 neighbours · lifecycle Standard → IA → Glacier.

**Interview questions**
- *Beginner:* Why not store images in the database?
- *Intermediate:* Find drivers within 2 km.
- *Senior:* Design typeahead at 10k QPS.

---

## 11 Security

**Analogy:** an office building — reception checks ID and issues a badge (authentication); the badge opens only certain floors (authorization) and expires (token expiry); sensitive papers travel in locked bags (encryption).

**Diagram:** user → identity provider → API gateway verifies token signature → service checks role **and ownership**. JWT = header . payload . signature.

**AuthN options:** sessions (easy to revoke) vs JWTs (stateless, hard to revoke) → hybrid of short access tokens (~15 min) + rotating, revocable refresh tokens. OAuth (delegated access), OIDC ("Sign in with Google"), SSO (Okta).
**AuthZ & data protection:** RBAC/ABAC, ownership checks, row-level security, encryption in transit (TLS/mTLS) and at rest (KMS), secrets managers, payment tokenization, bcrypt/argon2 for passwords. 401 = not authenticated; 403 = authenticated but not allowed.

**Tools:** Auth0, Cognito, Firebase/Supabase Auth, Clerk, Keycloak, Auth.js, Passport, Spring Security, Okta, Entra ID · Vault, Secrets Manager, Doppler, KMS · Let's Encrypt, ACM · Cloudflare/AWS WAF · OWASP ZAP, Snyk · OPA, Casbin, Oso.

**Common attacks → defences**
| Attack | Defence |
|---|---|
| SQL injection | Parameterized queries, least-privilege DB users, WAF |
| XSS | Output escaping, CSP, httpOnly cookies |
| CSRF | SameSite cookies, CSRF tokens, custom headers |
| IDOR | Ownership check every request, RLS, unguessable IDs |
| Stolen JWT | Short expiry, refresh rotation, denylist, device binding |
| DDoS | CDN/WAF absorption, rate limits, autoscaling, anycast |

**Interview questions**
- *Beginner:* Authentication vs authorization?
- *Intermediate:* Sessions or JWTs?
- *Senior:* Securing service-to-service calls (mTLS, zero trust, secrets).

---

## 12 Observability & deployment

**Analogy:** a car dashboard — metrics are gauges, logs are the trip diary, traces are the GPS route across services, alerts are warning lights.

**Diagram:** services → OpenTelemetry collector → Prometheus (metrics), Loki/Elasticsearch (logs), Jaeger/Tempo (traces) → Grafana dashboards + PagerDuty alerts; a trace ID travels in request headers.

**What to measure:** the four **golden signals** (latency, traffic, errors, saturation) · **RED** for services (rate, errors, duration) · **USE** for machines (utilization, saturation, errors) · business KPIs.
**Deployment strategies:** rolling (K8s default) · blue-green (instant rollback, double capacity) · canary (1% → 10% → 50% → 100% with metric-based auto-rollback) · feature flags · expand-then-contract DB migrations · CI/CD.

**Tools:** Prometheus, Grafana, ELK, Loki, CloudWatch · OpenTelemetry, Jaeger, Tempo, Zipkin · Datadog, New Relic, Dynatrace, Honeycomb · Sentry, Bugsnag · PagerDuty, Opsgenie · GitHub Actions, ArgoCD, Spinnaker, Argo Rollouts, Flagger · LaunchDarkly, Unleash, GrowthBook.

**Failure modes → fixes**
- Bad deploy → canary + auto-rollback, flags, one-click rollback.
- Alert fatigue → alert on SLO burn rate and user-facing symptoms only.
- "Which hop is slow?" → distributed tracing + per-endpoint p99.
- Logs fill disks → retention, ship off-box, sampling.
- Schema change locks a table → online migration tools, expand-contract.

**Numbers:** 99.9% SLO over 30 days ≈ 43 min error budget · example alerts: error rate > 1%, p99 > 500 ms.

**Interview questions**
- *Beginner:* Logs vs metrics vs traces?
- *Intermediate:* Roll out a risky payment change.
- *Senior:* SLOs and error budgets — how do they drive release decisions?

---

# Part B — Interview Playbook

## The 45-minute structure
| # | Step | Time | Focus |
|---|---|---|---|
| 1 | Requirements | 5 min | Functional + non-functional; ask, don't assume |
| 2 | Estimates | 3 min | DAU, peak QPS, read/write ratio, storage growth |
| 3 | API | 3 min | 3–5 key endpoints |
| 4 | Data model | 5 min | Entities, DB choice, shard key |
| 5 | High-level design | 10 min | Walk one request end to end |
| 6 | Deep dive | 15 min | The hardest 1–2 parts; follow the interviewer |
| 7 | Bottlenecks & failures | 4 min | 10× scale; cache / DB / region failure |

## Reference architecture
Clients → CDN → load balancer → API gateway → services → Redis cache → primary DB + replicas; Kafka → workers → object storage + search index.
Cross-cutting: rate limits, timeouts & circuit breakers, auth, OpenTelemetry, multi-AZ.

## Classic questions → topics to use
| Question | Topics | The hard part |
|---|---|---|
| URL shortener | 01, 04, 05 | Unique short IDs, read caching, 301 vs 302 |
| Rate limiter | 09, 04, 06 | Atomic token bucket in Redis; behaviour when Redis is down |
| Twitter/Instagram feed | 04, 05, 07 | Fan-out on write vs read; celebrity hybrid |
| WhatsApp / chat | 02, 05, 07, 06 | Connection servers, ordering, offline delivery |
| Notification system | 07, 09 | Fan-out, provider rate limits, dedupe |
| YouTube / Netflix | 10, 04, 07 | Transcoding pipeline, adaptive bitrate, CDN |
| Uber / Swiggy | 10, 02, 06, 07 | Geo-indexing, live location, matching, surge |
| Ticket booking | 05, 06, 09 | Seat holds with expiry, double booking, flash sales |
| Checkout / payments | 05, 06, 07, 11 | Idempotency, sagas, webhooks, reconciliation |
| Google Drive / Dropbox | 10, 05, 06 | Chunked upload, dedupe, sync conflicts |
| Typeahead | 10, 04 | Prefix index, offline aggregation, per-prefix cache |
| Web crawler | 07, 10, 09 | URL frontier, per-domain politeness, Bloom dedupe |
| Leaderboard | 04, 05 | Sorted sets, sharding by game, top-K vs rank |
| Google Docs | 06, 02 | OT/CRDT, WebSocket broadcast, version history |
| Metrics / logging platform | 07, 05, 12 | Kafka ingestion, time-series storage, downsampling |

## What interviewers score
Clarified requirements first · numbers that justify choices · a reason for every box · named trade-offs and alternatives · bottlenecks/failures found proactively · clear communication with check-ins.

## Mistakes that cost offers
- Drawing boxes before understanding the problem.
- Microservices + Kafka for a 1,000-user problem.
- Naming tools without saying why.
- Leaving single points of failure in your own diagram.
- Going silent instead of thinking aloud.
- Spending most of the time on the easy part.

## Practice plan
Redraw all 12 diagrams from memory, then one classic question per day on a 45-minute timer, speaking all seven steps aloud.

---

# Part C — Case Study: one food-delivery order

**Premise:** design a Swiggy-style food delivery app by following a single order (#HYD-48213 — a chicken dum biryani in Hyderabad, ₹349 via UPI, Friday ~8 pm) from tap to doorstep. Numbers are estimates; the design reflects common industry choices, not any company's real internals.

## The order's journey
1. Customer taps **Place order** → DNS + HTTPS → API gateway checks token and rate limit.
2. L7 load balancer routes `POST /v1/orders` to the order service; an **Idempotency-Key** makes retries safe.
3. Order service gets the total from pricing (gRPC) and starts an **orchestrated saga**.
4. Saga charges the payment, then asks the restaurant to accept (3-minute timer).
5. On acceptance, a nearby rider is assigned (rider locations in Redis).
6. Order events go to Kafka → notifications, analytics, loyalty points.
7. Rider GPS (every ~4 s) streams to the customer over a WebSocket.
8. Status moves through PICKED_UP → DELIVERED.

## Back-of-envelope scale
| Metric | Estimate |
|---|---|
| Daily active users | 20M (assumption) |
| Orders | 3M/day ≈ 35/s average, ~400/s at dinner peak |
| Peak reads | ~30k/s |
| GPS updates | ~40k/s (160k riders every 4 s) |
| New order data | ~15 GB/day (~5 KB/order) |
| Peak vs average | ~4× |
| Cache hit rate | ~97% on menus |

## Twelve chapters (problem → decision → failure drill → lesson)
| # | Topic | Key decisions | Failure drill | Lesson |
|---|---|---|---|---|
| 1 | Scalability | Stateless services, 3 AZs, CP for orders/payments, AP for menus/ETAs, autoscaling | One AZ loses power at peak; others absorb load thanks to ~50% headroom | Stay stateless; provision headroom before peak |
| 2 | APIs & network | REST for app, WebSocket for tracking, gRPC internally, idempotency keys, versioned URLs, signed webhooks | Network switch causes a retry; same key returns the original order | Idempotency keys make retries safe |
| 3 | Load balancing | L7 for APIs, L4 for WebSockets, outlier ejection, consistent hashing for cache, 5 s health checks, 30 s draining | Leaky pod times out; ejected, restarted, calls retried elsewhere | Match LB layer to traffic type |
| 4 | Caching & CDN | Cache-aside, delete on update, jittered TTLs, CDN images, **never cache checkout prices** | Popular menu key expires → stampede; a lock lets one request rebuild | Cache reads, never money; guard against stampedes |
| 5 | Databases | Postgres (orders/menus), Redis GEO (riders), Elasticsearch (search), ClickHouse (analytics), replicas, pooling, shard by city later | Lagging replica hides a new order → read from primary for 5 s after write | Choose storage per access pattern |
| 6 | Consistency | Orchestrated saga (Temporal), idempotent steps, order state machine | Restaurant never accepts → timer triggers refund + cancel + coupon | Every step needs a compensation |
| 7 | Queues | Kafka keyed by order ID, outbox, idempotent consumers, backoff, DLQ | Notification provider slows, lag grows; others unaffected, workers autoscale on depth | Sync order creation, async everything after |
| 8 | Architecture | Service per business capability, no shared tables, gRPC only when needed now, events otherwise; modular monolith for early stage | Slow offers service → 300 ms timeout falls back to "no offer" | Keep non-essential calls off the critical path |
| 9 | Resilience | Token-bucket limits, breakers, load shedding, retries only for idempotent calls | Full region outage → warm standby region + DNS failover (RPO < 1 min, RTO < 15 min, drilled quarterly) | Shed nice-to-haves first to protect the core |
| 10 | Storage, search & geo | Presigned S3 uploads, WebP resizing, CDC-fed search, H3 hex cells for riders (60 s expiry) | Closed restaurant still in search → verify live "open" flag before ordering | Don't trust the index for final decisions |
| 11 | Security | Phone OTP (rate-limited), 15-min JWTs + rotating refresh, RBAC + ownership, HMAC webhooks, mTLS, tokenized payments | IDOR attempt by editing order ID → ownership check returns 403; IDs random | AuthN isn't enough — check ownership on every resource |
| 12 | Observability & deploy | Golden signals, orders/min by city as key KPI, SLO burn-rate alerts, canary 5% → 25% → 100% with auto-rollback | Bad release breaks a payment path for a subset of users; only 5% exposed, rolled back in ~3 min | Canaries limit blast radius |

---

# Appendix — Numbers cheat sheet

| Fact | Value |
|---|---|
| Seconds per day | ~10⁵ |
| Peak vs average | 2–4× |
| 99.9% / 99.99% downtime per year | ~8.7 h / ~52 min |
| 99.9% monthly error budget | ~43 min |
| RAM / SSD / same-DC RTT / India–US RTT | 100 ns / 100 µs / 0.5 ms / 150–250 ms |
| App server capacity | 1k–10k QPS |
| Single SQL DB | 5k–20k QPS, a few hundred connections |
| Redis vs DB latency | ~1 ms vs 10–50 ms |
| Cache hit 95% | ~20× fewer DB reads |
| Modulo rehash 4→5 nodes | ~80% keys move |
| Consistent hashing | ~1/N keys move; 100–200 vnodes/server |
| Quorum | R + W > N; majority = ⌊N/2⌋+1 |
| Health check / drain | ~5 s, eject after 2–3 fails / ~30 s |
| Access token lifetime | ~15 min |
| Idempotency key retention | ~24 h |
| HyperLogLog memory | ~12 KB |
| Multipart upload part | 5–100 MB |
| Canary ramp | 1% → 10% → 50% → 100% |
