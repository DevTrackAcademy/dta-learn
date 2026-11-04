Three patterns appear in almost every event-driven design: **fan-out** (one event, many recipients), **CQRS** (separate models for writing and reading), and **event sourcing** (the events *are* the data).

## Fan-out: on write, on read, or both?

A user opens their home feed: the latest posts from the 300 accounts they follow.

| Approach | How | Reads | Writes | Breaks when |
| --- | --- | --- | --- | --- |
| **Fan-out on read** (pull) | At read time, fetch recent posts from all 300 accounts and merge | Slow: 300 lookups and a merge | Cheap: 1 write | Users follow many accounts; feeds are read constantly |
| **Fan-out on write** (push) | At post time, copy the post id into every follower's **inbox** | Fast: one lookup | 1 write **per follower** | A celebrity with 50M followers posts |
| **Hybrid** | Push for normal accounts; **pull** for accounts above a follower threshold, merged at read time | Fast, plus a few pulls | Bounded | Rarely. This is what large social networks do |

```text
post by friend (300 followers)   → 300 inbox writes (async, via a queue)
post by celebrity (50M followers) → stored once; followers merge it in at read time
read feed = inbox (precomputed) ∪ recent posts of the celebrities I follow → sort → top 50
```

The same thinking applies to **notifications** (fan out to 10M followers through a queue, with provider rate limits and dedupe) and to **chat groups** (small groups push; huge channels pull).

## CQRS: different models for writes and reads

**Command Query Responsibility Segregation** keeps the **write model** (normalised, transactional, validated) separate from one or more **read models**, each shaped for one screen or query, kept up to date from events.

```text
commands ──► order service (Postgres, normalised) ──► events ──► projector ──► read models:
                                                                   ├─ "restaurant dashboard" (Redis)
                                                                   ├─ "order search" (Elasticsearch)
                                                                   └─ "city analytics" (ClickHouse)
```

| Pays off when | Costs |
| --- | --- |
| Reads and writes have very different shapes or scale | Read models are **eventually consistent** (lag) |
| Many screens need different denormalised views | More moving parts: projectors, replays, monitoring |
| Cross-shard or cross-service queries are needed | Rebuilding a read model takes time and tooling |

:::tip You probably already do "CQRS-lite"
A Postgres primary for writes plus an Elasticsearch index fed by CDC is CQRS. You don't need a framework to use the idea.
:::

## Event sourcing: store what happened

Instead of storing the current balance, store every event: `WalletOpened`, `Deposited 500`, `Withdrawn 200`. The current state is a **replay** of the events.

| Benefits | Costs |
| --- | --- |
| A complete audit trail, by construction | Replaying long histories is slow, so you need **snapshots** |
| Rebuild any past state ("what did we know at 8 pm?") | Event schemas live forever, so versioning is hard |
| New read models can be built later by replaying | Querying current state needs projections |
| Natural fit with streams and CQRS | A steep learning curve; easy to over-apply |

Use it where the history *is* the product: ledgers, wallets, order lifecycles, compliance. Don't use it for a user's profile picture.

## In the next labs

First the **feed**: fan-out on write, then the celebrity hybrid. Then in the architecture section, an **event-sourced wallet** with command validation, snapshots and a CQRS read model.
