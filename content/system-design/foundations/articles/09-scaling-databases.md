Your app servers scale out easily because they're stateless. The database holds the state, so it's the hardest part to scale. Take the steps **in this order**, cheapest first:

```text
single DB → indexes → cache → read replicas → partitioning → sharding
```

## 1. Indexes

An index is a sorted structure (usually a **B-tree**) that lets the database find rows without scanning the whole table: reads go from O(n) to O(log n).

```sql
-- "my orders, newest first" scans every order without this:
CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);
```

- **Column order matters** in a composite index: `(customer_id, created_at)` serves `WHERE customer_id = ? ORDER BY created_at`, but not `WHERE created_at > ?` on its own.
- Indexes **cost writes**: every insert updates every index. Don't index everything.
- Use `EXPLAIN` to check that a query uses the index you expect.

## 2. Connection pooling

A database handles only a few hundred connections. 50 app servers × 20 connections each = 1,000. Put a pooler (**PgBouncer**, RDS Proxy) between them so many app connections share a few database connections.

## 3. Read replicas

```text
            writes                 async copy (ms to seconds behind)
 app ───────────────► primary ────────────────┬──────────────┐
  │                                           ▼              ▼
  └─────────── reads ────────────────► replica 1       replica 2
```

The primary takes every write; replicas copy its changes and serve reads. That scales **reads**, not writes, and it introduces **replication lag**.

Try it: save a new name, then reload the profile straight away.

::interactive[sd-replication]{"width":"wide","props":{"mode":"lag","lag":2},"title":"Replication lag","caption":"Reload right after saving: the replica hasn't caught up. Then turn on read-your-writes."}

**Read-your-writes** fixes the most visible symptom: for a few seconds after a user's own write, send *their* reads to the primary. Everyone else keeps reading from replicas.

| Problem | Fix |
| --- | --- |
| A user can't see their own write | Read-your-writes: route that user to the primary for ~5 s |
| A replica falls far behind | Monitor lag; take replicas over a threshold out of rotation |
| The primary dies | Automatic failover to a replica (Multi-AZ, Patroni). Async replicas may lose the last few writes, so use a synchronous standby for critical data |

## 4. Partitioning and sharding

When one machine can't hold the data or the write rate, split it:

- **Partitioning**: split a big table *inside* one database, for example orders by month. Old partitions can be archived cheaply.
- **Sharding**: split data across *several* databases, for example `shard = hash(user_id) % 4`.

| Sharding strategy | Good | Bad |
| --- | --- | --- |
| **Hash** of a key | Even spread | Range queries hit every shard |
| **Range** (A–F, G–M…) | Easy range scans | Hot spots (everyone signs up today) |
| **Geography** | Low latency; data stays in-country | Uneven regions |
| **Directory** (lookup table) | Flexible moves | The directory must be highly available |

A good **shard key** is used in most queries, has many distinct values, and spreads load evenly. `user_id` is often good; `country` usually isn't (one country dominates).

:::warning Sharding is a one-way door
Cross-shard joins, transactions and unique constraints get hard, and changing the shard key later means migrating everything. Exhaust indexes, caching, replicas and vertical scaling first. Many large companies run on a few big Postgres primaries for years.
:::

## What breaks

| Failure | Fix |
| --- | --- |
| Slow queries | Indexes, `EXPLAIN`, no `SELECT *`, fix N+1 queries, archive old data |
| Too many connections | Pooling (PgBouncer) |
| Replication lag | Read-your-writes; lag monitoring |
| A hot shard | A better key; split big tenants; add a random suffix to hot keys (salting) |
| Someone runs `DELETE` without `WHERE` | Point-in-time recovery, *tested* restores, soft deletes |

## In the next lab

You'll write the router between an app and a replicated database: writes to the primary, reads spread across replicas, read-your-writes, and lagging replicas skipped.

## Say this in the interview

> "Postgres primary with two read replicas, PgBouncer in front, and read-your-writes for five seconds after a user's own write. Indexes on the hot query paths. I'd only shard, by user_id, once writes outgrow a single primary, and the numbers say that's years away."
