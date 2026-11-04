Replicas give you durability and read scale. They also raise two hard questions: **how many copies must agree** before a write counts, and **who is in charge** when the leader disappears?

::video[Replication, Quorums and Consensus]()

## Think of it like a family group chat choosing dinner

**Strong consistency**: wait until everyone has replied. **Eventual**: order now, sort it out later. **Quorum**: the majority wins. **Leader**: one person decides, and everyone follows until they go quiet.

## Leader-based replication

Most databases (Postgres, MySQL, MongoDB, Kafka partitions) have **one leader** per piece of data that accepts writes and streams them to **followers**.

| Mode | Write is confirmed when… | Trade-off |
| --- | --- | --- |
| **Asynchronous** | The leader has it | Fast; the last few writes can be lost on failover |
| **Synchronous** (one standby) | The leader **and** one standby have it | No loss on failover; every write waits a round trip |
| **Quorum / semi-sync** | A majority have it | Survives minority failures without a single slow replica blocking writes |

## Leaderless quorums (Dynamo-style)

Cassandra, DynamoDB and Riak let any replica accept reads and writes. With **N** replicas, a write waits for **W** acknowledgements and a read asks **R** replicas and keeps the newest version.

```text
N = 3, W = 2, R = 2:   R + W = 4 > 3 → every read set overlaps every write set
write v7 → [r1 ✓] [r2 ✓] [r3 …lagging]
read     →        [r2 v7] [r3 v6]   → newest wins: v7 ✓
```

**R + W > N** guarantees a read overlaps the latest write. Lower R or W for speed and availability; raise them for freshness. Try it below, and take replicas down.

::interactive[sd-quorum]{"width":"wide","title":"Quorum replication","caption":"With R = W = 1 and N = 3, find a sequence that gives a stale read. Then try W = 2, R = 2 with one replica down."}

Stale replicas are repaired by **read repair** (fix replicas a read found behind), **hinted handoff** (a neighbour holds writes for a node that's down) and **anti-entropy** (background comparison with Merkle trees).

## Consensus: Raft in one page

Leader election, configuration and locks need **consensus**: a majority agreeing on one value, even with failures. **Raft** (etcd, Consul, CockroachDB, Kafka's KRaft) works like this:

1. Nodes are **followers**. If a follower hears no heartbeat from a leader for a random timeout, it becomes a **candidate** and asks for votes for a new **term**.
2. A candidate with votes from a **majority** becomes **leader** for that term.
3. The leader appends commands to its log and replicates them. An entry is **committed** once a majority has it.
4. A node with a stale log can't win an election, so committed entries survive.

| Cluster size | Majority | Failures tolerated |
| --- | --- | --- |
| 3 | 2 | 1 |
| 4 | 3 | 1 (no better than 3!) |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

That's why consensus clusters have an **odd** number of nodes: a 4th node adds cost and latency but no extra failure tolerance.

## Split brain and fencing

A network partition (or a long GC pause) can leave an **old leader** that still thinks it's in charge while a **new leader** is elected. Both accept writes: **split brain**.

- **Majority quorums**: the old leader can't reach a majority, so its writes don't commit.
- **Leases**: leadership expires unless renewed.
- **Fencing tokens**: every new leader (or lock holder) gets a higher number, and storage **rejects writes carrying an older token**. This is the only defence against a paused process waking up and writing.

```text
leader A (token 33) pauses for 40 s ──► lease expires ──► leader B elected (token 34)
A wakes up, writes with token 33 ──► storage has seen 34 ──► REJECTED ✓
```

## Say this in the interview

> "Leader per partition with a synchronous standby in another zone for payments; quorum reads and writes (R = W = 2, N = 3) for the cart store; and etcd for leader election, with fencing tokens on every write so a paused ex-leader can't corrupt data."
