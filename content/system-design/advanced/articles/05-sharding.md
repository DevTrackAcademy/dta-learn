Sharding splits one logical database across many machines. It's the only way to scale **writes** and **data size** past one server, and it's also the decision that's hardest to undo. This article covers the choices that matter.

## Choosing the shard key

The shard key decides which shard every row lives on. A good key:

1. **Appears in most queries**, so most requests touch one shard.
2. **Has high cardinality** (many distinct values), so data can spread.
3. **Spreads load evenly**, both data *and* traffic.

| Product | Good key | Why | Bad key | Why |
| --- | --- | --- | --- | --- |
| Chat | `conversation_id` | Messages are always read per conversation | `user_id` | A message belongs to two users |
| Food delivery | `city_id` (+ hash) | 95% of queries are city-scoped | `restaurant_id` alone | Cross-restaurant city queries hit every shard |
| SaaS | `tenant_id` | Tenant isolation, per-tenant queries | `created_at` | All new writes go to one shard |
| URL shortener | `code` (hashed) | Lookups are by code | `owner_id` | Redirects don't know the owner |

## Strategies

| Strategy | How | Good | Watch out |
| --- | --- | --- | --- |
| **Hash** | `hash(key) % N`, or a hash ring | Even spread | Range queries hit every shard |
| **Range** | Key ranges (A–F, G–M…) | Range scans; easy splits | Hot spots on recent or popular ranges |
| **Directory** | A lookup table: key → shard | Move anything anywhere | The directory must be HA and cached |
| **Geo** | By region | Latency; data residency laws | Uneven regions |

Real systems combine them. **Vitess** (MySQL) and **Citus** (Postgres) do hash sharding with a routing layer; DynamoDB and Cassandra hash partition keys onto a ring.

## Hot shards and hot keys

Even with a perfect hash, real traffic is skewed: one mega-restaurant chain, one celebrity, one viral link.

| Problem | Fix |
| --- | --- |
| One tenant is 30% of the data | Give it a dedicated shard (directory-based placement) |
| One key gets 50,000 writes/s | **Salt** it: `counter:42#0..#15`, write to a random one, sum on read |
| One key gets 500,000 reads/s | Cache it in-process and at the edge; replicate it |
| A new range is always hot (time-based keys) | Hash or prefix the key; don't shard by timestamp alone |

## Cross-shard queries

Once data is split, some questions span shards:

- **Scatter-gather**: ask every shard and merge. Fine for rare admin queries, terrible on a hot path.
- **Denormalise**: store the data where it's read (an order row carries the restaurant name).
- **A separate read model**: stream changes into a warehouse or search index built for cross-cutting queries (CQRS, a later section).
- **Global secondary indexes**: a second copy partitioned by another key (DynamoDB GSIs), updated asynchronously.

:::warning Cross-shard transactions
A transaction that touches two shards is a distributed transaction. Avoid it by choosing a key that keeps a transaction's rows together, or use a saga (later in this course).
:::

## Rebalancing without downtime

1. **Pre-split**: create many more logical partitions than machines (e.g. 1,024 partitions on 8 nodes), and move whole partitions instead of re-hashing rows.
2. **Double-write, then backfill**: write to old and new placement, copy history, verify, switch reads, stop the old writes.
3. **Throttle the copy**, so the migration itself doesn't cause an outage.

## Say this in the interview

> "Shard orders by city with 256 logical partitions mapped to physical shards, so we can move partitions as cities grow. The biggest chains get dedicated partitions. Cross-city analytics go to ClickHouse via CDC, so no hot-path query needs to cross shards."
