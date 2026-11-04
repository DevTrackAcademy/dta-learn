Order **#HYD-48213**: one chicken dum biryani, ₹349 by UPI, Friday 8 pm in Hyderabad. Follow it from tap to doorstep and you'll meet every idea in both courses. The numbers are estimates and the design reflects common industry choices, not any company's real internals.

::video[Case Study: One Food-Delivery Order]()

## The scale

| Metric | Estimate |
| --- | --- |
| Daily active users | 20M |
| Orders | 3M/day ≈ 35/s average, **~400/s** at dinner peak |
| Peak reads (menus, search, tracking) | ~30,000/s |
| Rider GPS updates | 160k riders every 4 s ≈ **40,000/s** |
| New order data | ~15 GB/day |
| Menu cache hit rate | ~97% |

## The journey

```text
 1. tap "Place order" ─► DNS ─► CDN ─► L7 LB ─► API gateway (JWT, rate limit)
 2. POST /v1/orders  (Idempotency-Key) ─► order service
 3. pricing (gRPC, 300 ms timeout) ─► orchestrated saga starts (Temporal)
 4. charge UPI ─► wait for restaurant accept (3-min timer)
 5. accepted ─► dispatch: nearby free rider from Redis GEO / H3 cells
 6. events (outbox → Kafka, keyed by order id) ─► notifications, analytics, loyalty
 7. rider GPS every ~4 s ─► Kafka ─► latest position ─► WebSocket to the customer
 8. PICKED_UP ─► DELIVERED ─► saga completes
```

## Twelve decisions, twelve failure drills

| # | Area | Decisions | Failure drill | Lesson |
| --- | --- | --- | --- | --- |
| 1 | **Scale** | Stateless services in 3 zones; CP for orders and payments, AP for menus and ETAs; autoscaling with ~50% headroom at peak | A zone loses power at 8 pm; the other two absorb the load | Stay stateless; provision headroom **before** the peak |
| 2 | **APIs** | REST for apps, gRPC inside, WebSocket for tracking, idempotency keys, versioned URLs, signed webhooks | The phone switches networks and retries; the same key returns the original order | Idempotency keys make retries safe |
| 3 | **Load balancing** | L7 for APIs, L4 for WebSockets, outlier ejection, 5 s health checks, 30 s draining | A pod with a memory leak slows down; it's ejected, restarted, and calls retry elsewhere | Match the LB layer to the traffic type |
| 4 | **Caching** | Cache-aside for menus, delete on update, jittered TTLs, CDN images; **never cache checkout prices** | The top restaurant's menu key expires at peak; single-flight lets one request rebuild | Cache reads, never money; guard against stampedes |
| 5 | **Databases** | Postgres for orders and menus, Redis GEO for riders, Elasticsearch for search, ClickHouse for analytics; replicas and pooling; shard by city later | A lagging replica hides the new order; read-your-writes routes to the primary for 5 s | Choose storage per access pattern |
| 6 | **Consistency** | Orchestrated saga, idempotent steps, an explicit order state machine | The restaurant never accepts; the timer fires: refund, cancel, apology coupon | Every step needs a compensation |
| 7 | **Streams** | Kafka keyed by order id, transactional outbox, idempotent consumers, backoff, DLQ | The SMS provider slows down and its lag grows; other consumers are unaffected; workers scale on lag | Order creation is sync; everything after it is async |
| 8 | **Architecture** | A service per business capability, no shared tables; sync calls only when needed now | The offers service slows down; a 300 ms timeout falls back to "no offer" | Keep non-essential calls off the critical path |
| 9 | **Resilience** | Token-bucket limits, breakers, load shedding, retries only for idempotent calls at one layer | A full region outage: warm standby + DNS failover (RPO < 1 min, RTO < 15 min, drilled quarterly) | Shed the nice-to-haves first to protect the core |
| 10 | **Storage, search and geo** | Presigned S3 uploads, WebP resizing, CDC-fed search, H3 cells for riders with a 60 s expiry | A closed restaurant still shows in search; the live "open" flag is checked before ordering | Don't trust the index for final decisions |
| 11 | **Security** | Phone OTP (rate-limited), 15-min JWTs with rotating refresh tokens, RBAC + ownership, HMAC webhooks, mTLS, tokenised payments | Someone edits the order id in the URL; the ownership check returns 403, and ids are random | Authentication isn't enough: check ownership on every resource |
| 12 | **Operations** | Golden signals, orders/min by city as the key KPI, SLO burn-rate alerts, canary 5% → 25% → 100% with auto-rollback | A release breaks a payment path for some users; only 5% are exposed, rolled back in ~3 min | Canaries limit the blast radius |

## Deep dive: dispatching a rider

1. Riders' latest positions live in Redis, bucketed by H3 cell, expiring after 60 s, so offline riders vanish. Older GPS timestamps are ignored.
2. On acceptance, look up the restaurant's cell plus its neighbours, filter by real distance (≤ 3 km), drop busy riders, and rank by ETA (not straight-line distance).
3. Offer the job to the best rider with a 20 s timeout; on decline, try the next one. The assignment is a conditional update (`rider.busy IS NULL`), so two orders can't claim the same rider.
4. No rider? Widen the radius, or queue the order and retry when riders free up. Surge pricing comes from the demand/supply ratio per cell.

## Deep dive: the money path

- The idempotency key at the API means the customer is charged at most once per tap.
- The saga persists every step; a crash resumes from the last recorded step instead of starting again.
- The payment provider's webhook (HMAC-verified, deduped by event id) is the source of truth for "captured"; a nightly **reconciliation** job compares the ledger with the provider's settlement report.

## In the capstone lab

You'll build the core of this: idempotent order creation, the restaurant timer with refunds, and a dispatcher that assigns the nearest free rider while ignoring out-of-order GPS.
