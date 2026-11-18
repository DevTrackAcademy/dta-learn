The Foundations course gave you the building blocks. This course is about what happens **between** them: data spread over many machines that disagree, transactions that span services, failures that feed on themselves, and the trade-offs senior engineers are expected to name without being asked.

::video[How Senior Engineers Think About Systems]()

## What changes at the senior level

| Junior answer | Senior answer |
| --- | --- |
| "Add a cache." | "Cache-aside with jittered TTLs; a lock on rebuild for the top 100 hot keys; we accept ~10 s of staleness on menus but never on prices." |
| "Use Kafka." | "Kafka keyed by order id, so each order's events stay ordered; 12 partitions for ~1,200 events/s at peak; idempotent consumers; outbox to publish." |
| "Shard the database." | "Not yet: 400 writes/s fits one primary. When it doesn't, shard by city, because 95% of queries are city-scoped and cross-city queries go to the warehouse." |
| "Add retries." | "One retry at the edge only, with jitter and a 10% retry budget, behind a circuit breaker, because retries at every layer multiply into a storm." |

The difference isn't more boxes. It's **numbers, failure modes and trade-offs** attached to every box.

## The course map

| Section | Big question |
| --- | --- |
| Trade-offs that drive every design | What do CAP, PACELC and availability maths actually force you to choose? |
| Partitioning | How do you split data so nodes can come and go? |
| Replication and consensus | How do copies agree, and what does "the latest value" even mean? |
| Transactions across services | How do you keep money correct without a global transaction? |
| Streams and event-driven systems | How do events flow, stay ordered and fan out to millions? |
| Architecture at scale | When should a monolith split, and how do you split it safely? |
| Resilience engineering | Why do outages get worse, and how do you stop them? |
| Data at scale | Stampedes, hot keys, isolation anomalies and double booking |
| Geo, search and probabilistic structures | Nearby riders, Bloom filters, HyperLogLog, search pipelines |
| Security at scale | OAuth/OIDC, token rotation, zero trust, signed webhooks |
| Operating at scale | SLOs, burn-rate alerts, canary analysis, safe migrations |
| Interview mastery | The senior playbook, a full case study, and 15 classic questions |

## How this course works

Same rhythm as before: a **video** and **article** for the concept, an **animation** to explore it, a **lab** where you build the mechanism (a hash ring, a quorum store, a saga orchestrator, a circuit breaker, a burn-rate alerter…), an **interactive practice session**, and a **quiz**. The labs are harder: more edge cases, more hidden tests.

:::info Prerequisites
You should be comfortable with everything in **System Design Foundations**: load balancers, cache-aside, replicas and sharding basics, queues, idempotency keys, JWTs, token buckets and the interview framework. If any of these feel shaky, revisit that course first.
:::

## The running example

Most examples follow one product: a food delivery app at the scale of a large Indian city network. Around 20M daily users, ~400 orders per second at dinner peak, 160,000 riders sending GPS every 4 seconds. The final section traces **one order** through every idea in the course.
