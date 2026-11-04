The moment data lives on more than one machine, the machines can disagree. CAP and PACELC are the vocabulary for *how* you let them disagree, and each part of a product usually needs a different answer.

::video[CAP, PACELC and the Consistency Spectrum]()

## CAP: during a partition, pick one

A **network partition** splits your nodes into groups that can't talk to each other. Partitions happen: a switch fails, a zone loses connectivity, a GC pause looks like a dead node. While it lasts, a node that receives a request must choose:

- **CP (consistency)**: refuse to answer unless it's sure the answer is current. Some users get errors.
- **AP (availability)**: answer anyway, maybe with stale data, and reconcile later. Everyone gets an answer, but not always the same one.

Try it: cut the network, then write on each side in CP and AP mode, and heal it.

::interactive[sd-replication]{"width":"wide","props":{"mode":"cap"},"title":"A network partition","caption":"In AP mode, write on both sides, then heal: one write is silently lost to last-write-wins."}

:::warning "CA" isn't a real option
You can't choose to have no partitions. In a distributed system, P is a fact of life. CAP only describes what you do **when** one happens.
:::

## PACELC: and when there's no partition?

PACELC adds the everyday trade-off: **E**lse (no partition), choose **L**atency or **C**onsistency. Waiting for replicas in other zones or regions before answering costs milliseconds on *every* request, not just during failures.

| System | Partition (P) → | Else (E) → | Example |
| --- | --- | --- | --- |
| Spanner, CockroachDB | C | C (pays latency for consensus) | Global bank ledger |
| Postgres with sync replica | C | C (waits for the standby) | Payments primary |
| DynamoDB / Cassandra (tunable) | A | L (fast local answers) | Carts, activity feeds |
| Postgres + async replicas | A for reads | L | Read-heavy product pages |

## The consistency spectrum

```text
strongest ──────────────────────────────────────────────────────── weakest
linearizable → sequential → causal → read-your-writes → monotonic reads → eventual
```

| Model | Guarantee | Feels like |
| --- | --- | --- |
| **Linearizable** | Every read sees the latest committed write, as if there's one copy | A single database |
| **Causal** | If B was caused by A, everyone sees A before B | Replies never appear before the question |
| **Read-your-writes** | You always see *your own* writes | Your profile edit shows immediately |
| **Monotonic reads** | You never see time go backwards | A comment doesn't vanish on refresh |
| **Eventual** | If writes stop, all copies converge | Like counts that settle after a few seconds |

## Choosing per feature

| Feature | Model | Why |
| --- | --- | --- |
| Payments, wallet balance, seat inventory | CP / linearizable | Double-spending or overselling is unacceptable |
| Order status for the customer | Read-your-writes | Stale is OK for others, never for the person who acted |
| Menus, ratings, ETAs, like counts | AP / eventual | Seconds of staleness are invisible; availability matters more |
| Chat messages | Causal (per conversation) | Replies must follow what they reply to |

## Say this in the interview

> "Payments and inventory are CP: during a partition the minority side refuses writes. Menus, ratings and ETAs are AP with eventual consistency, because a few seconds of staleness is fine and availability matters more. The order page gives each customer read-your-writes."
