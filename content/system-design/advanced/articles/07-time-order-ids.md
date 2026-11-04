On one machine, "which happened first?" is easy: look at the clock. Across machines, clocks drift, NTP corrections jump backwards, and a message can arrive before the event that caused it. Distributed systems use **logical time** instead.

## Why wall clocks lie

- Server clocks drift by milliseconds per day and are corrected in jumps (NTP).
- Two servers can disagree by tens of milliseconds, more than the gap between two writes.
- **Last-write-wins by timestamp** silently drops a write when the "later" write came from the server with the slower clock.

:::warning Don't order events with timestamps from different machines
Use them for display ("2 minutes ago"). For correctness, use sequence numbers from one place, logical clocks, or consensus.
:::

## Lamport clocks: a consistent order

Every node keeps a counter:

```text
on a local event:          counter += 1
on sending a message:      counter += 1; attach counter
on receiving (with c):     counter = max(counter, c) + 1
```

If A **happened before** B, then `L(A) < L(B)`. But the reverse isn't true: `L(A) < L(B)` doesn't prove A caused B. Lamport clocks give a total order everyone agrees on, not causality.

## Vector clocks: detecting concurrency

Each node keeps **one counter per node**. Comparing two vector clocks tells you:

| Comparison | Meaning |
| --- | --- |
| Every entry of A ≤ B, at least one smaller | A **happened before** B: B can overwrite A |
| The reverse | B happened before A |
| Some entries bigger, some smaller | **Concurrent**: neither saw the other. This is a real conflict |

```text
phone (offline) edits cart:  {phone: 3, web: 2}
web edits cart:              {phone: 2, web: 3}
→ concurrent: merge (union of items), or ask the user. Don't just pick one.
```

Dynamo-style stores and some sync engines use version vectors to detect conflicts. **CRDTs** (counters, sets, text) go further: data types that **merge automatically** without conflicts. They power collaborative editors (Yjs, Automerge) and offline-first apps.

**Hybrid logical clocks (HLC)** combine wall time with a logical counter: close to real time, but still consistent with causality. CockroachDB and YugabyteDB use them.

## Unique IDs at scale

| Approach | Sortable by time? | Coordination | Notes |
| --- | --- | --- | --- |
| Database auto-increment | Yes | One DB is the bottleneck | Fine for one primary |
| UUID v4 (random) | No | None | 128 bits; random inserts fragment B-tree indexes |
| **UUID v7 / ULID** | Yes (time prefix) | None | A good default today |
| **Snowflake** (64-bit) | Yes | Each worker needs a unique id | `timestamp | worker id | sequence` |
| Block allocation (ranges) | Roughly | Lease ranges from a central counter | Short codes (URL shorteners) |

```text
Snowflake: 41 bits milliseconds since epoch | 10 bits worker id | 12 bits sequence
→ 4,096 ids per millisecond per worker, sortable by time, no coordination per id
```

Time-sortable IDs make "latest 50 messages" an efficient range scan, and new rows land at the end of the index instead of all over it.

## In the next lab

You'll build a Dynamo-style quorum store (W acknowledgements, newest of R replies, read repair), then compare vector clocks to separate "happened before" from "concurrent".
