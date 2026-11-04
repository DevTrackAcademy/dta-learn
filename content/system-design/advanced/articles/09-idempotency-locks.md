In a distributed system, everything is eventually retried: by clients, load balancers, queues, orchestrators. **Idempotency** makes retries harmless. **Distributed locks** make sure only one worker does something at a time, and they're harder to get right than they look.

## "Exactly once" is a property you build

Networks give you at-most-once or at-least-once delivery. **Exactly-once *processing*** comes from at-least-once delivery **plus** an idempotent effect:

| Technique | How | Good for |
| --- | --- | --- |
| **Idempotency key** | The client sends a unique key; the server stores key → response for ~24 h | Payments, order creation |
| **Processed-ID table** | Insert `message_id` in the same transaction as the effect; a duplicate violates the unique constraint | Queue consumers |
| **Upserts / natural keys** | `INSERT … ON CONFLICT (order_id) DO NOTHING` | Projections, read models |
| **Conditional writes** | `UPDATE … WHERE version = 7` | State machines |
| **Idempotent by design** | "Set status = PAID", not "add ₹349" | Wherever possible |

:::tip Store the response, not just "seen"
When a duplicate idempotency key arrives, return **the same response** as the first time (including errors). If the first attempt is still running, return `409` (or make the caller wait), never a second execution.
:::

Kafka offers "exactly-once semantics" for **read → process → write back to Kafka** using transactions. Once a side effect leaves Kafka (an email, a payment call, a write to another database), you're back to idempotency.

## Distributed locks

Sometimes only one worker may act: one scheduler instance runs the 2 a.m. payout, or one process rebuilds a hot cache key.

| Tool | How | Notes |
| --- | --- | --- |
| Redis `SET key owner NX PX 30000` | Set if absent, with an expiry | Simple and fast; not safe for correctness on its own |
| Redlock (5 Redis nodes) | Majority of independent nodes | Debated; still needs fencing |
| etcd / ZooKeeper / Consul | Leases backed by consensus | The right tool when correctness matters |
| Database row lock | `SELECT … FOR UPDATE` / advisory locks | Great when the protected data is in that DB |

### The problem every lock has

```text
worker A gets lock (expires in 30 s) → GC pause for 40 s → lock expires
worker B gets the lock → writes
worker A wakes up, still thinks it holds the lock → writes → corruption
```

No lock service can stop a paused process from waking up. The fix is a **fencing token**: the lock service hands out an increasing number with every grant, and the **storage rejects** any write carrying a lower token than one it has already seen.

:::warning Efficiency lock vs correctness lock
If two workers occasionally doing the same job is merely wasteful (say, rebuilding a cache), a Redis lock is fine. If it would corrupt data or double-charge, use consensus-backed leases **and** fencing tokens, or redesign so the operation is idempotent and needs no lock.
:::

## Avoiding locks entirely

- **Partition the work**: route each order id to one consumer (a Kafka partition), so only one worker ever sees it.
- **Optimistic concurrency**: read a version, write `WHERE version = ?`, retry on conflict.
- **Single-writer principle**: one owner per piece of state; everyone else sends it commands.

## Say this in the interview

> "At-least-once everywhere, with idempotency built in: client idempotency keys on create endpoints, a processed-message table written in the same transaction as each consumer's effect, and conditional updates on the order state machine. Where we need mutual exclusion for correctness, etcd leases with fencing tokens checked by the storage layer."
