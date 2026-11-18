# Video briefs: System Design: Intermediate to Senior (Level 2)

One brief per video, in course order. Paste each block into the explainer pipeline field of the same name.

- **Article** is a focused source text for that video only, cut down from the full lesson article so the script stays on topic. The full article is linked for reference.
- **Key points** are what the video must teach, in teaching order.
- **Already known** is what the viewer has learned in earlier lessons and doesn't need explained again (a one-line reminder is fine).
- **Out of scope** is what the script must not explain, usually because another video or article covers it.
- **Glossary** terms are the exact words the video should use.

Shared rules for every video:

- The viewer has finished **System Design Foundations**: load balancers, cache-aside, replicas and sharding basics, queues, idempotency keys, JWTs, token buckets, canaries and the 45-minute interview framework. Don't re-teach those; one-line callbacks are fine.
- The running example is a **food-delivery app** across a large Indian city network: ~20M daily users, ~400 orders per second at dinner peak, 160,000 riders sending GPS every 4 seconds (~40,000 updates per second). Use it wherever the article does.
- Use the same numbers as the article. Don't invent new statistics.
- Each video follows the arc **a problem → the fix → the next problem that fix creates**, and ends by handing off to the article and lab.
- The video title must match the `::video[...]` line in the article exactly.

---

## V1. How Senior Engineers Think About Systems

- **Title (exact):** How Senior Engineers Think About Systems
- **Full article:** [advanced/articles/01-welcome.md](../advanced/articles/01-welcome.md)
- **Target length:** 3–4 minutes
- **Arc:** the same diagram is scored "junior" and "senior" → numbers, failure modes and trade-offs on every box → this course teaches what happens between the boxes

### Article

Two engineers draw the same design for a food-delivery app: a load balancer, app servers, a cache, a database, a queue. One is scored junior, the other senior. The boxes are identical. The difference is what each engineer says about them.

Take the cache. The junior answer is "add a cache". The senior answer is: "cache-aside with jittered TTLs, a lock on rebuild for the top 100 hot keys, and we accept about 10 seconds of staleness on menus but never on prices." Take retries. The junior answer is "add retries". The senior answer is: "one retry at the edge only, with jitter and a 10% retry budget, behind a circuit breaker, because retries at every layer multiply into a storm." Take the database. The junior answer is "shard it". The senior answer is: "not yet. 400 writes per second fits one primary. When it doesn't, shard by city, because 95% of queries are city-scoped."

Each senior answer attaches three things to the box: **numbers**, **failure modes**, and a **named trade-off**. That's the shift this course trains.

The Foundations course gave you the building blocks. This course is about what happens **between** them. The sections fall into four groups. The first is about data spread over many machines: what CAP and PACELC force you to choose, how to split data so nodes can come and go, how copies agree, and how to keep money correct without one global transaction. The second is about how a system is shaped: event streams, and when a monolith should split. The third is about surviving real-world pressure: outages that get worse on their own, hot keys and double bookings, finding nearby riders, and security across hundreds of services. The fourth is about running it and proving it: SLOs, burn-rate alerts, canary analysis, and senior-level interview practice.

The rhythm is the same as before: an article, an animation to explore, a lab where you build the mechanism, a practice session and a quiz. The labs are harder, with more edge cases and more hidden tests.

Most examples follow one product: a food-delivery app at the scale of a large Indian city network. That's around 20 million daily users, about 400 orders per second at dinner peak, and 160,000 riders each sending their GPS position every 4 seconds, which is about 40,000 location updates per second. The final section traces one single order through every idea in the course.

### Key points

1. Open: the same diagram scored junior and senior. Why?
2. Show two or three junior-vs-senior pairs side by side (cache, retries, database). Highlight the numbers, the failure mode and the trade-off in each senior answer.
3. Name the shift: numbers, failure modes and trade-offs on every box.
4. The course map in four groups (data across machines; system shape; surviving pressure; operating and interviewing), not as twelve section titles.
5. The same lesson rhythm, but harder labs.
6. Meet the running example and why its numbers matter: 20M daily users, ~400 orders/s at peak, 40,000 GPS updates/s. Promise the final case study that follows one order.
7. Close: the first question is what happens when machines disagree → CAP and PACELC.

### Already known to the viewer

- All of System Design Foundations: building blocks, cache-aside, TTL jitter, stampedes, replicas, sharding basics, queues, retries with backoff and jitter, circuit breakers, rate limits, SLOs, canaries, and the interview framework.

### Out of scope

- Explaining any new concept (CAP, Kafka partitions, consensus, sagas). They appear only as course-map topics.
- The Kafka junior-vs-senior example. It needs partition vocabulary the viewer doesn't have yet.
- Prices, sign-up and platform navigation.
- Re-teaching Foundations content.

### Glossary

| Term | Meaning |
| --- | --- |
| Trade-off | What you give up to get something else, stated explicitly |
| Failure mode | A specific way a component can break, and what happens when it does |
| Retry budget | A cap on retries, e.g. at most 10% of normal traffic |
| Jittered TTL | A cache expiry with a random amount added so keys don't expire together |
| Hot key | One key that receives far more traffic than the rest |
| City-scoped query | A query that only needs data from one city |
| Running example | The food-delivery app used across the whole course |

---

## V2. CAP, PACELC and the Consistency Spectrum

- **Title (exact):** CAP, PACELC and the Consistency Spectrum
- **Full article:** [advanced/articles/02-cap-pacelc.md](../advanced/articles/02-cap-pacelc.md)
- **Target length:** 6–8 minutes
- **Arc:** a network partition splits three nodes → choose CP or AP per feature → even without a partition, every request trades latency for consistency (PACELC)

### Article

Your data lives on three database nodes. A network switch fails, and one node can no longer talk to the other two. This is a **network partition**: the nodes are split into groups that can't reach each other. Partitions really happen. A switch fails, a zone loses connectivity, or a long pause in one process makes it look dead.

During a partition, a node that receives a request has to choose. It can **refuse** to answer unless it's sure the answer is current; some users get errors, but nobody gets wrong data. That choice is **CP**, consistency. Or it can **answer anyway**, maybe with stale data, and reconcile later; everyone gets an answer, but not always the same one. That choice is **AP**, availability.

Here's what AP costs. During the partition, a customer updates their delivery address on one side, and a support agent updates it on the other. When the network heals, the two versions must be merged. With **last-write-wins**, the system keeps the version with the later timestamp, and the other write is silently lost.

People sometimes say "pick two of three: consistency, availability, partition tolerance". But you can't choose to have no partitions. In a distributed system, partitions are a fact of life. CAP only describes what you do **when** one happens.

**PACELC** adds the everyday trade-off. **If** there's a **P**artition, choose **A** or **C**. **E**lse, when everything is healthy, choose **L**atency or **C**onsistency. Waiting for replicas in other zones before answering costs milliseconds on **every** request, not only during failures. A Postgres primary with a synchronous standby chooses consistency both times and pays that latency. DynamoDB or Cassandra in their fast settings choose availability and low latency.

Consistency isn't just on or off; it's a ladder. At the top, **linearizable**: every read sees the latest write, as if there were only one copy. Below it, **causal**: if B was caused by A, everyone sees A before B, so replies never appear before the question. Then **read-your-writes**: you always see your own changes. Then **monotonic reads**: you never see time go backwards, so a comment doesn't vanish on refresh. At the bottom, **eventual**: if writes stop, all copies converge.

Each part of the product picks its own rung. Payments, wallet balances and seat inventory are CP, because double spending or overselling is unacceptable. The customer's order status needs read-your-writes: stale is fine for others, never for the person who placed it. Menus, ratings, delivery estimates and like counts are AP with eventual consistency, because a few seconds of staleness is invisible and availability matters more. Chat messages need causal order, so replies follow what they reply to.

### Key points

1. Open: a cable cut splits three nodes (show it in 3D).
2. Define a network partition and why it really happens.
3. CP: the minority side refuses writes; some users see errors.
4. AP: both sides accept writes and diverge; on heal, last-write-wins silently loses one write. Show the lost write.
5. "CA" isn't a real option: partitions aren't optional.
6. PACELC: else, latency vs consistency, paid on every request. One CP/C example and one AP/L example.
7. The consistency ladder, top to bottom, with a one-line "feels like" for each rung.
8. Choose per feature: wallet and seats CP; order status read-your-writes; menus, ratings and ETAs AP; chat causal.
9. Close: once you accept data on many machines, the next question is how to split it so nodes can come and go → partitioning and consistent hashing.

### Already known to the viewer

- From Foundations: primary and read replicas, replication lag, read-your-writes, availability zones.
- From V1 of this course: the running example and the junior vs senior framing.

### Out of scope

- Availability maths, error budgets and the nines (the next article).
- How quorums and Raft work (V4).
- Sequential consistency in detail (name it on the ladder at most).
- Vector clocks, CRDTs and conflict resolution beyond last-write-wins (the time and order article).
- Spanner and CockroachDB internals.

### Glossary

| Term | Meaning |
| --- | --- |
| Node | One machine in a distributed system |
| Network partition | Nodes split into groups that can't communicate |
| CAP | During a partition, a system chooses consistency or availability |
| CP | Refuse to answer rather than risk returning stale data |
| AP | Always answer, even if the data may be stale; reconcile later |
| Last-write-wins | On conflict, keep the version with the later timestamp; the other is lost |
| PACELC | If partitioned, A or C; else, latency or consistency |
| Linearizable | Every read sees the latest write, as if there's one copy |
| Causal consistency | If B was caused by A, everyone sees A before B |
| Read-your-writes | You always see your own writes |
| Monotonic reads | You never see data go back in time |
| Eventual consistency | If writes stop, all copies converge |

---

## V3. Partitioning and Consistent Hashing

- **Title (exact):** Partitioning and Consistent Hashing
- **Full articles:** [advanced/articles/04-consistent-hashing.md](../advanced/articles/04-consistent-hashing.md) (main) and [05-sharding.md](../advanced/articles/05-sharding.md) (hot keys)
- **Target length:** 6–8 minutes
- **Arc:** growing from 4 to 5 cache nodes with `% N` causes ~80% misses and the database melts → hash ring plus virtual nodes → hot keys the ring can't fix

### Article

You have a cache cluster of 4 nodes. A simple rule decides where each key lives: `node = hash(key) % 4`. Traffic grows, so you add a fifth node, and the rule becomes `% 5`. Almost every key now maps to a different node. About **80% of the cache misses at once**, all those reads fall through to the database, and the database falls over. Consistent hashing exists to prevent exactly this.

Picture a circle, the **hash ring**, with about 4 billion positions (2³²). You hash each **node** onto the ring, and you hash each **key** onto the same ring. A key belongs to the **first node you meet walking clockwise** from it.

Now add a node. It lands at one point on the ring and takes over only the keys on the arc just before it, which used to belong to its clockwise neighbour. Every other key stays where it was. About **1/N** of keys move, where N is the new number of nodes, instead of 80%. Removing a node is just as gentle: its keys move to the next node clockwise, and nothing else changes.

There's a catch. With one point per server, the arcs between points are random sizes, so one server can own several times as many keys as another: anywhere from 3 to 20 times. The fix is **virtual nodes**: give each server many points on the ring, for example 150 (`n1#0` up to `n1#149`). With 100–200 points per server, the busiest server holds only about 1.2–1.3 times as many keys as the quietest. Virtual nodes have two more benefits. A bigger server can take more points (a **weight**). And when a server is removed, its keys spread over many servers instead of landing on one neighbour.

This idea is everywhere: distributed caches, databases such as Cassandra and DynamoDB that place partitions on a ring, load balancers that route the same key to the same server, and CDNs choosing which edge server stores an object.

But consistent hashing spreads **keys** evenly, not **load**. One celebrity restaurant's menu is still one key on one node. If that key gets 500,000 reads a second, no ring can help. Reads like that need a short-lived **in-process cache** on every app server, plus copies at the edge. For a key with huge **write** traffic, such as a counter getting 50,000 writes per second, you **salt** it: split it into `counter:42#0` up to `counter:42#15`, write to a random one, and add them up when reading.

### Key points

1. Open: show modulo reshuffling as 4 → 5 nodes; ~80% of keys move; misses flood the database.
2. The ring: hash nodes and keys onto one circle; a key belongs to the first node clockwise. Animate keys walking clockwise.
3. Adding a node steals one arc from one neighbour: about 1/N of keys move. Removing one moves only its keys.
4. Uneven arcs with one point per server (3–20× imbalance) → virtual nodes (~150 per server) → ~1.2–1.3×. Also mention weights and spreading a removed server's keys.
5. Where it's used, grouped (caches, databases, load balancers, CDNs).
6. What the ring doesn't solve: hot keys. Reads → in-process and edge caches; writes → salting the key, then summing on read.
7. Close: data split across nodes needs copies that agree → replication, quorums and consensus.

### Already known to the viewer

- From Foundations: sharding with `hash(user_id) % N`, shard keys, hot shards, cache-aside, hot keys and in-process caches.
- From V2: nodes and partitions (a network partition is a different meaning of "partition"; don't confuse them).

### Out of scope

- Rendezvous hashing (one line at most).
- Choosing shard keys per product, range/directory/geo strategies (the sharding article).
- Cross-shard queries and rebalancing with pre-split partitions (the sharding article).
- Maglev and Envoy internals.
- Hash function maths.

### Glossary

| Term | Meaning |
| --- | --- |
| Modulo hashing | `node = hash(key) % N`; changing N moves most keys |
| Hash ring | A circle of positions where nodes and keys are both placed by hashing |
| Clockwise owner | A key belongs to the first node clockwise from its position |
| Consistent hashing | Placing keys on a hash ring so adding or removing a node moves only about 1/N of keys |
| Virtual node | One of many points on the ring that belong to the same physical server |
| Weight | Giving a bigger server more virtual nodes |
| Imbalance | The ratio between the busiest and quietest server's share of keys |
| Hot key | One key with far more traffic than any other |
| Salting | Splitting a hot key into several keys (`#0`–`#15`) and combining them on read |
| In-process cache | A small cache inside each app server's memory |

---

## V4. Replication, Quorums and Consensus

- **Title (exact):** Replication, Quorums and Consensus
- **Full article:** [advanced/articles/06-quorums-consensus.md](../advanced/articles/06-quorums-consensus.md)
- **Target length:** 7–9 minutes
- **Arc:** replicas disagree and the leader disappears → R + W > N, and Raft elections → zombie leaders → fencing tokens

### Article

Copies of data give you durability and read scale. They also raise two hard questions. How many copies must agree before a write counts? And who is in charge when the leader disappears?

Think of a family group chat choosing dinner. **Strong consistency** is waiting until everyone has replied. **Eventual consistency** is ordering now and sorting it out later. A **quorum** is "the majority wins". A **leader** is one person who decides, and everyone follows until that person goes quiet.

Most databases use a **leader**: one node per piece of data accepts writes and streams them to **followers**. The question is when a write counts as confirmed. With **asynchronous** replication, it's confirmed once the leader has it; that's fast, but the last few writes can be lost if the leader dies. With **synchronous** replication to one standby, the leader and the standby both have it; nothing is lost on failover, but every write waits for a round trip. With a **quorum**, a majority must have it, so the system survives minority failures without one slow replica blocking writes.

Some stores, such as Cassandra and DynamoDB, have no leader: any replica accepts reads and writes. With **N** replicas, a write waits for **W** acknowledgements, and a read asks **R** replicas and keeps the newest version. If **R + W > N**, every read overlaps at least one replica that has the latest write. With N = 3, W = 2 and R = 2, that's 4 > 3. A write of version 7 lands on replicas 1 and 2 while replica 3 lags. A read asks replicas 2 and 3, gets version 7 and version 6, and keeps 7. But with R = 1 and W = 1, a write can land on replica 1 while a read asks only replica 3, and you get stale data. Replicas that fall behind are fixed by **read repair**: when a read finds a stale replica, it writes the newer value back.

Leader election needs something stronger: **consensus**, a majority agreeing on one value even with failures. **Raft** is the common algorithm, used by etcd, Consul and CockroachDB. Nodes start as **followers**. If a follower hears no heartbeat from the leader within a random timeout, it becomes a **candidate** and asks for votes for a new **term**, a numbered election round. A candidate with votes from a majority becomes leader for that term. The leader appends commands to its log and replicates them, and an entry is **committed** once a majority has it. A node with an out-of-date log can't win an election, so committed entries survive.

Because everything needs a majority, cluster size matters. A 3-node cluster needs 2 votes and tolerates 1 failure. A 4-node cluster needs 3 and still tolerates only 1, so the fourth node adds cost and no safety. A 5-node cluster tolerates 2. That's why consensus clusters have an odd number of nodes.

One danger remains: **split brain**, two nodes both acting as leader. Majorities prevent most of it, because an old leader that can't reach a majority can't commit. But a process can pause, for example for a long garbage-collection pause, and wake up still believing it's the leader. Here's the scenario: leader A holds token 33, pauses for 40 seconds, its lease expires, and leader B is elected with token 34. A wakes up and writes with token 33. The fix is a **fencing token**: every new leader gets a higher number, and the storage rejects any write carrying a token lower than one it has already seen. A's write is rejected.

### Key points

1. Open: replicas disagree, and the leader vanishes. How many copies must agree, and who's in charge?
2. Family-chat analogy, mapped back: wait for everyone = strong, order now = eventual, majority = quorum, one decider = leader.
3. Leader-based replication: async vs sync vs quorum, and what each risks.
4. Leaderless quorums: N, W, R. Show the overlap diagram (N=3, W=2, R=2 → 4 > 3) and the newest version winning, then a stale read with R = W = 1.
5. Read repair as the way stale replicas catch up.
6. Raft election step by step: heartbeat timeout → candidate → term → majority vote → leader; commit on majority; stale logs can't win.
7. Cluster sizing: 3 tolerates 1, 4 still tolerates 1, 5 tolerates 2 → odd sizes.
8. Split brain, then the paused leader (token 33 vs 34) stopped by a fencing token at the storage.
9. Close: next problem, a single business action that spans several services' databases → distributed transactions.

### Already known to the viewer

- From Foundations: primary and replicas, replication lag, failover.
- From V2: network partitions, CP vs AP, linearizable vs eventual consistency.
- From V3: data placed on several nodes.

### Out of scope

- Lamport clocks, vector clocks, CRDTs and unique-id schemes (the time and order article).
- Hinted handoff and Merkle-tree anti-entropy (name at most).
- Paxos, Raft log compaction, snapshots and membership changes.
- Distributed locks with Redis and Redlock (the idempotency and locks article). Fencing appears here only for leaders.
- Exact database replication settings.

### Glossary

| Term | Meaning |
| --- | --- |
| Leader | The node that accepts writes for a piece of data |
| Follower | A node that copies the leader's writes |
| Asynchronous replication | A write is confirmed once the leader has it |
| Synchronous replication | A write is confirmed once the leader and a standby have it |
| Quorum | A majority (or a set number) of replicas that must respond |
| N / W / R | Number of replicas / acknowledgements needed for a write / replicas asked on a read |
| R + W > N | The rule that makes every read set overlap every write set |
| Read repair | Fixing a stale replica found during a read |
| Consensus | A majority of nodes agreeing on one value despite failures |
| Raft | A consensus algorithm based on leader elections and a replicated log |
| Term | A numbered election round in Raft |
| Candidate | A follower asking for votes to become leader |
| Committed | Stored on a majority, so it survives failures |
| Split brain | Two nodes both acting as leader |
| Lease | Leadership that expires unless renewed |
| Fencing token | An increasing number given to each new leader; storage rejects writes with older tokens |

---

## V5. Distributed Transactions: 2PC, Sagas and the Outbox

- **Title (exact):** Distributed Transactions: 2PC, Sagas and the Outbox
- **Full article:** [advanced/articles/08-distributed-transactions.md](../advanced/articles/08-distributed-transactions.md)
- **Target length:** 7–9 minutes
- **Arc:** the customer paid, but no order exists → a saga with compensations, plus the transactional outbox → everything gets retried → idempotency and locks

### Article

Placing a food order touches four services: orders, payments, restaurants and dispatch. Each has its own database. There's no single transaction that covers all four. So how do you avoid the worst outcome: the customer has paid, and no order exists?

The classic answer is **two-phase commit** (2PC). A coordinator asks every participant to **prepare**, which means lock what's needed and promise to commit. If everyone says yes, the coordinator tells them all to **commit**. It's atomic across participants, but it **blocks**: if the coordinator dies after the prepare step, the participants hold their locks and wait. It's also slow, and one slow participant stalls everyone. So 2PC lives inside distributed databases, but it's rarely used between services owned by different teams.

The common answer between services is a **saga**. A saga splits the work into local transactions, one per service, and gives each step a **compensating action** that undoes it in business terms. For the order: step 1 creates the order as PENDING, and its compensation cancels it. Step 2 charges ₹349, and its compensation refunds ₹349. Step 3 waits up to 3 minutes for the restaurant to accept, and its compensation tells the restaurant to drop the order. Step 4 assigns a rider. If step 3 fails because the restaurant never accepts, the saga runs the compensations for the earlier steps in reverse order: refund the payment, then cancel the order.

Four rules make sagas safe. First, compensations are business actions, not rollbacks: a refund is a new transaction, and it appears on the customer's statement. Second, every step and every compensation must be idempotent, because they will be retried. Third, retry temporary failures before compensating: a timeout isn't a "no". Fourth, sagas aren't isolated: other parts of the system can see the PENDING order mid-saga, so you design explicit states like PENDING and CONFIRMED.

There are two ways to run a saga. In **orchestration**, a central orchestrator calls each step and knows the whole flow, which suits complex flows with timers and compensations, like orders and payments. In **choreography**, each service reacts to the previous service's events, and no single place shows the flow, which suits simple, linear reactions.

One more gap remains. The order service must save the order **and** publish an "OrderPlaced" event. If it crashes between the two, the order exists but nobody hears about it. This is the **dual-write problem**. The fix is the **transactional outbox**: in the same database transaction that inserts the order, also insert the event into an `outbox` table. Both happen, or neither does. A separate relay reads the outbox, publishes each event, and marks it sent. The relay might publish an event twice, so consumers must stay idempotent.

That's the pattern of this whole section: everything is retried, by clients, queues and orchestrators. Making retries harmless, and making sure only one worker acts at a time, is the next topic.

### Key points

1. Open: four services, four databases; "paid but no order".
2. 2PC: prepare, then commit. Show it blocking when the coordinator dies after prepare. Explain why it's rare between services.
3. The saga: the four-step order with its compensations (cancel, refund ₹349, tell the restaurant, nothing after the last step).
4. Animate the restaurant failing at step 3 and compensations running backwards: refund, then cancel.
5. The four saga rules: compensations are business actions; everything is idempotent; retry before compensating; not isolated, so use explicit states.
6. Orchestration vs choreography, and when each fits.
7. The dual-write crash, then the outbox: one transaction writes both the order and the event; a relay publishes; consumers stay idempotent.
8. Close: everything is retried → idempotency and locks (next article and lab).

### Already known to the viewer

- From Foundations: ACID transactions, idempotency keys, queues, at-least-once delivery, idempotent consumers, the outbox named as a gap.
- From V4: majority, leaders, fencing (not needed here, but known).

### Out of scope

- XA protocol details, and 2PC inside Spanner or CockroachDB.
- Temporal or Step Functions APIs and code.
- Distributed locks and fencing for workers (the idempotency and locks article).
- Kafka exactly-once transactions.
- Event sourcing and CQRS.
- How CDC-based outbox relays work inside (Debezium).

### Glossary

| Term | Meaning |
| --- | --- |
| Distributed transaction | One business action that changes data in several services or databases |
| Two-phase commit (2PC) | A coordinator asks all participants to prepare, then to commit |
| Coordinator | The process that runs 2PC |
| Blocking | Participants waiting with locks held, unable to proceed |
| Saga | A sequence of local transactions, each with a compensating action |
| Compensating action | A business action that undoes an earlier step, e.g. a refund |
| Orchestration | A central orchestrator calls each saga step |
| Choreography | Each service reacts to the previous service's events |
| PENDING / CONFIRMED | Explicit order states that show a saga in progress or finished |
| Dual-write problem | Writing to a database and publishing an event separately, so a crash leaves one done and one not |
| Transactional outbox | Writing the event into an outbox table in the same transaction as the data change |
| Relay | A process that publishes outbox rows and marks them sent |

---

## V6. Streams and Event-Driven Systems

- **Title (exact):** Streams and Event-Driven Systems
- **Full articles:** [advanced/articles/10-logs-and-streams.md](../advanced/articles/10-logs-and-streams.md) (main) and [11-fanout-cqrs-es.md](../advanced/articles/11-fanout-cqrs-es.md) (fan-out)
- **Target length:** 7–9 minutes
- **Arc:** many teams need order events, in order, with replay → a partitioned log keyed by order id, with consumer groups → celebrities and fan-out

### Article

Several teams need every order event. Notifications needs them to text the customer. Analytics needs them for dashboards. Loyalty needs them to award points. And each order's events must arrive in order: "placed", then "paid", then "accepted". A queue can't do this, because it hands each message to one worker and then forgets it.

A **log** keeps every event, in order, for days, and lets any number of independent readers go through it at their own pace, or **replay** it from the beginning. Kafka is the best-known example.

A log is organised into **topics**, such as `order-events`, and each topic is split into **partitions**. A partition is an ordered, append-only list of events, where each event has a position called an **offset**. The producer picks the partition from the event's **key**: `partition = hash(key) % P`. Key the events by order id, and all of one order's events land in the same partition, in order.

A **consumer group** is one team's set of readers. Within a group, each partition is read by exactly one consumer. Different groups are independent: notifications and analytics each read every event, with their own positions. Consumers **commit offsets**, meaning "I've processed up to 812". After a crash, they resume from the last committed offset, so a few events get processed again. So the rule is: process the event idempotently, then commit the offset.

Several consequences follow. Ordering is per partition only, so you key by the thing whose events must stay in order. Parallelism is capped by the partition count: with 6 partitions, at most 6 consumers in a group are busy, and a seventh sits idle. The partition count is hard to change later, because changing P re-maps keys, the same problem as modulo hashing. And a **hot key** lives on one partition, so one consumer handles all of it however many you add.

The health metric for a stream is **consumer lag**: how far behind a group is. Alert on lag in time ("notifications are 2 minutes behind"), not just in message counts. A slow consumer doesn't hurt producers, because the log simply grows. But retention is finite: with 7 days of retention, a consumer that falls more than 7 days behind loses data.

Now a harder case: delivering one event to millions. A user's home feed shows the latest posts from the 300 accounts they follow. **Fan-out on read** fetches recent posts from all 300 accounts when the feed opens: one cheap write, but slow reads. **Fan-out on write** copies each new post's id into every follower's feed inbox at posting time: fast reads, but one write per follower. That breaks when a celebrity with 50 million followers posts. The **hybrid** is what large social networks do: push posts from normal accounts, store celebrity posts once, and merge them in at read time.

### Key points

1. Open: many teams need the same order events, in order, with replay. A queue can't do it.
2. Queue vs log side by side: deleted after one reader vs kept and replayable by many.
3. Topic → partitions → offsets. Key by order id: `hash(key) % P` puts one order's events in one partition, in order.
4. Consumer groups: one consumer per partition per group; groups are independent. Commit offsets after idempotent processing (at-least-once).
5. The rules: ordering per partition only; parallelism capped by partitions (show an idle 7th consumer); partition count is hard to change; a hot key stays on one partition.
6. Lag grows during a rush; alert on lag in time; retention limits (7 days).
7. The celebrity post: fan-out on read vs on write vs the hybrid.
8. Close: as services multiply, how should the system itself be split? → architecture.

### Already known to the viewer

- From Foundations: work queue vs pub/sub vs log; at-least-once delivery; idempotent consumers; DLQs; queue depth.
- From V3: modulo hashing re-maps keys when N changes; hot keys.
- From V5: the transactional outbox publishes events.

### Out of scope

- Stream processing: windows, event time, watermarks, Flink (one line at most).
- CQRS and event sourcing (the fan-out/CQRS article and the architecture lab).
- Kafka vs RabbitMQ vs SQS comparisons.
- Kafka exactly-once transactions, broker replication, and KRaft.
- Notification provider rate limits and chat fan-out.

### Glossary

| Term | Meaning |
| --- | --- |
| Log (stream) | An append-only, ordered record of events, kept for days and replayable |
| Topic | A named stream of events, e.g. `order-events` |
| Partition | One ordered, append-only slice of a topic |
| Offset | An event's position within a partition |
| Key | The value that decides an event's partition, e.g. order id |
| Consumer group | A set of consumers sharing a topic's partitions; each group reads everything independently |
| Commit offset | Recording how far a consumer has processed |
| Replay | Reading events again from an earlier offset |
| Consumer lag | How far a consumer group is behind the newest event |
| Retention | How long the log keeps events, e.g. 7 days |
| Fan-out | Delivering one event to many recipients |
| Fan-out on write (push) | Copying a post into each follower's inbox when it's posted |
| Fan-out on read (pull) | Fetching and merging posts when the feed is opened |
| Hybrid fan-out | Push for normal accounts, pull for celebrity accounts |

---

## V7. Architecture: From Monolith to Microservices

- **Title (exact):** Architecture: From Monolith to Microservices
- **Full article:** [advanced/articles/12-architecture.md](../advanced/articles/12-architecture.md)
- **Target length:** 6–8 minutes
- **Arc:** one codebase slows 200 engineers → services split by capability, each owning its data → the distributed monolith and cascading failures

### Article

The food-delivery app started as one codebase. Now 200 engineers work in it. Every release needs everyone's changes to be ready, one team's bug breaks another team's feature, and shipping slows to a crawl. Architecture is mostly about **people**: how many teams change the system, how independently they need to ship, and what one team's mistake can break.

Think of a restaurant kitchen. A **monolith** is one chef doing everything: simple and fast to start, but one person is the bottleneck. **Microservices** are stations (tandoor, curry, desserts), each with its own cook and its own pantry, passing tickets between them. There's more throughput, but now the stations need coordination.

There are three main options. A **monolith** is one deployable application with one database: simple, easy to change, with local transactions, but teams collide and one bad deploy breaks everything. A **modular monolith** is still one deployable application, but with strict internal modules and boundaries: it keeps most of the simplicity and leaves clean seams for later. **Microservices** are independently deployable services, each owning its data: you gain team autonomy, independent scaling and fault isolation, and you pay with network calls, distributed data and more operations.

The sensible default is a modular monolith. You split out a service when there's a concrete reason: a team needs to deploy independently, a component has very different scaling needs, or isolating its failures is worth the network hop.

When you do split, do it well. Split by **business capability** (orders, payments, catalogue, dispatch), not by technical layer such as "the database service". Each service **owns its data**: no other service reads its tables; they use its API or its events. Prefer events for things that don't need an immediate answer, and keep synchronous calls for the critical path, always with timeouts and fallbacks.

How do you get there from a big monolith? Not with a rewrite. The **strangler fig** pattern moves one capability at a time. You put a gateway in front, route orders traffic to a new orders service, and leave everything else going to the monolith. Then you move the next capability. The monolith shrinks until it can be deleted.

Splitting badly creates new problems. A **distributed monolith** is services that must still deploy together, share business-logic libraries, and call each other in long synchronous chains: all the costs of microservices, none of the benefits. A **shared database**, where five services write the same tables, couples them invisibly. **Chatty calls**, where one page load makes 40 service calls, are slow and fragile; the fix is a backend that aggregates calls per client, or a precomputed read model.

The worst is the **cascading failure**. The recommendations service slows down. Checkout calls it synchronously and waits. Checkout's threads fill up with waiting requests, and now checkout is down too, because of a feature nobody needs to pay. Stopping that spread is the next topic.

### Key points

1. Open: 200 engineers in one codebase; shipping slows. Architecture is about people.
2. Kitchen analogy, mapped back: one chef = monolith, stations with their own pantries = microservices owning their data, tickets = events/calls.
3. Monolith vs modular monolith vs microservices: what each buys and costs.
4. The default is a modular monolith; the three concrete reasons to split.
5. Splitting well: by business capability, each service owns its data, events by default, sync only on the critical path with timeouts.
6. Strangler fig: route one capability at a time through the gateway until the monolith can be deleted.
7. The smells: distributed monolith, shared database, chatty calls, each with its fix.
8. Close on the cascading failure: slow recommendations take checkout down → resilience engineering (V8).

### Already known to the viewer

- From Foundations: API gateway, backend-for-frontend, timeouts, circuit breakers (basic).
- From the availability-maths article: every synchronous dependency multiplies in its availability (a callback is fine).
- From V5 and V6: sagas, the outbox, events and logs.

### Out of scope

- Serverless and event-driven as separate styles (one line at most).
- Service-mesh internals, Kubernetes and service discovery.
- Bulkheads, retry budgets and load shedding (V8).
- Event sourcing and CQRS (the event-sourcing lab).
- Team-topology theory and org charts.

### Glossary

| Term | Meaning |
| --- | --- |
| Monolith | One deployable application with one database |
| Modular monolith | One deployable application with strict internal module boundaries |
| Microservices | Independently deployable services, each owning its data |
| Business capability | A business function such as orders, payments or dispatch |
| Owns its data | No other service reads its tables directly; others use its API or events |
| Critical path | The calls a user request must wait for |
| Strangler fig | Moving a monolith to services one capability at a time behind the same front door |
| Distributed monolith | Services that must still deploy and change together |
| Shared database | Several services writing the same tables |
| Chatty calls | Many service calls to serve one page |
| Cascading failure | One slow or failing service taking down the services that call it |

---

## V8. Resilience Engineering: Stopping Failures from Spreading

- **Title (exact):** Resilience Engineering: Stopping Failures from Spreading
- **Full articles:** [advanced/articles/13-resilience-patterns.md](../advanced/articles/13-resilience-patterns.md) (main) and [14-disaster-recovery.md](../advanced/articles/14-disaster-recovery.md) (RPO/RTO teaser only)
- **Target length:** 7–9 minutes
- **Arc:** a 10-second database outage becomes an hour-long one → one retry layer, jitter, budgets, breakers, bulkheads and shedding → losing a whole region → disaster recovery

### Article

The orders database goes down for 10 seconds. An hour later, the app is still down, and the database has been healthy for 59 minutes of it. Most large outages aren't caused by one failure. They're caused by the system's **reaction** to a failure.

Here's the reaction. The request passes through four layers, and each layer tries a failed call three times. One user request can become 3 × 3 × 3 × 3 = **81** calls to the database, exactly when it's struggling. When the database comes back, it's hit by that multiplied load and fails again. Failures cause retries, and retries cause failures. The system is stuck in a bad state even though the original problem is gone. That's a **metastable failure**.

The defences work together. First, **retry at one layer only**, usually the edge. That alone turns 81 calls into 3. Second, **exponential backoff with jitter**, so retries spread out instead of arriving in synchronised waves. Third, a **retry budget**: retries capped at about 10% of normal traffic, so they can never multiply load. Fourth, a **circuit breaker**: for example, if 50% or more of the last 20 calls failed, stop calling for 30 seconds, then let one trial call through. That gives the dependency room to recover.

Timeouts need care too. Every call's timeout comes from the dependency's p99 plus a margin. And **deadlines propagate**: if the user's request has 800 ms left, a downstream call shouldn't wait 2 seconds. Pass the remaining time along with each call.

The next defence is borrowed from ships. Ships have watertight compartments, called **bulkheads**, so one leak doesn't sink the ship. In software, give each dependency its own pool of threads or connections. The checkout service gets 50 connections for payments, 10 for offers and 5 for recommendations. If recommendations hangs, only its 5 are stuck, and payments still have all 50.

When demand is simply higher than capacity, choose **what** to drop instead of letting everything slow down. That's **load shedding**. Drop low-priority work first, such as recommendations and analytics, to protect checkout and order tracking. Reject early at the edge with a fast 503 and a `Retry-After` header, before the request uses resources. And bound every queue, because an unbounded queue is just a slow outage that also eats memory.

Put together, the 10-second outage stays a 10-second outage. But what if the failure isn't one database, but an entire cloud region? Then two numbers matter: **RPO**, how much data you can afford to lose, and **RTO**, how long you can afford to be down. That's disaster recovery, in the next article.

### Key points

1. Open: a 10-second database outage becomes an hour-long one.
2. Retries multiply: four layers × three tries = 3⁴ = 81 calls. Show it climbing up the layers.
3. Metastable failure: load stays above capacity after the cause is gone. Show it on a load-vs-capacity chart.
4. Apply each fix in turn on the same chart: retry at one layer (81 → 3), backoff with jitter, a retry budget (~10%), a circuit breaker.
5. Timeouts from p99 plus margin, and deadline propagation (800 ms left → don't wait 2 s).
6. Ship analogy, mapped back: compartments = bulkheads = separate pools per dependency (50/10/5). Recommendations hanging doesn't touch payments.
7. Load shedding: drop recommendations, keep checkout; fast 503 + Retry-After at the edge; bound every queue.
8. Close: a whole region failing → RPO and RTO teaser → disaster recovery article and the circuit-breaker lab.

### Already known to the viewer

- From Foundations: timeouts from p99, exponential backoff, jitter, circuit-breaker states, 503 and Retry-After, the 3⁴ = 81 warning.
- From V7: cascading failure from a slow service.
- From the availability-maths article: SLOs and error budgets.

### Out of scope

- Disaster-recovery patterns (pilot light, warm standby, active-active), failover steps and game days (the DR article).
- Distributed rate limiting with Redis and Lua (one sentence at most).
- Cells and cell-based architecture in detail.
- Resilience library names and their configuration.
- Chaos-engineering tools.

### Glossary

| Term | Meaning |
| --- | --- |
| Retry storm | Retries from many layers multiplying load on a failing service |
| Metastable failure | A system stuck in a bad state after the original cause is gone, held there by its own reaction |
| Retry at one layer | Only one layer in the call chain retries; the others fail fast |
| Retry budget | A cap on retries, e.g. 10% of normal traffic |
| Circuit breaker | Stops calling a failing dependency for a cooldown, then tests with one trial call |
| Deadline propagation | Passing the remaining time budget to downstream calls |
| Bulkhead | A separate pool of threads or connections per dependency, so one can't starve the others |
| Load shedding | Rejecting low-priority work early to protect the core |
| Bounded queue | A queue with a maximum size |
| RPO | Recovery point objective: how much data you can afford to lose |
| RTO | Recovery time objective: how long you can afford to be down |

---

## V9. Data at Scale: Caches, Isolation and Double Booking

- **Title (exact):** Data at Scale: Caches, Isolation and Double Booking
- **Full articles:** [advanced/articles/15-caching-at-scale.md](../advanced/articles/15-caching-at-scale.md) (caches) and [16-isolation-locking.md](../advanced/articles/16-isolation-locking.md) (isolation, double booking)
- **Target length:** 7–9 minutes
- **Arc:** a hot key melts Redis, and two fans buy one seat → single-flight, local caches, conditional updates and holds with expiry → concurrency anomalies you can't see in tests

### Article

Two problems show up only at scale. A single menu key is read so often that one Redis server melts. And two fans click the last seat in a stadium at the same moment, both pay, and there's one seat.

Start with caches. At small scale, a cache is a speed boost. At large scale, the cache **is** the system: the database can no longer survive without it. That changes how you treat its failures.

When a hot key expires, thousands of requests miss at the same instant and all hit the database. That's a **stampede**, and the fix comes in layers. **Single-flight** lets only one request per key rebuild it, while the others wait for its result. **Stale-while-revalidate** serves the slightly old value while one background refresh runs. **TTL jitter**, for example 600 seconds plus or minus 60, stops keys written together from expiring together.

A **hot key** is a different problem: one key read 500,000 times a second saturates one Redis server, however good your hashing is. The main fix is a **local in-process cache** on every app server with a very short TTL, one to five seconds, which absorbs most of the reads. You can also copy the key (`menu:42#0` to `#9`) and read a random copy, and cache public data at the edge.

Now the seat. Two transactions run at the same time. Both read "stock = 10". Both compute 9. Both write 9. Two tickets sold, one decrement recorded. That's a **lost update**. You might expect the database to prevent it, but the default **isolation level** in PostgreSQL, **read committed**, doesn't. Isolation levels are a ladder. Read committed prevents reading uncommitted changes. Repeatable read also prevents a row changing between two reads in one transaction. **Serializable** prevents everything, including a subtle anomaly called **write skew**, but it costs aborted transactions that must be retried. Here's write skew: two doctors are on call, and each checks that the other is still on call, then signs off, and nobody is left. Each transaction alone was valid; together they broke the rule.

For lost updates there are simple fixes: an atomic update (`SET stock = stock - 1 WHERE stock > 0`), a row lock, or **optimistic concurrency**, where you write only if the version you read is still current.

Double booking has a standard design. First, **hold** the seat with one conditional update: claim it only if it's free, or if an earlier hold has expired, and set the hold to expire in 5 minutes. If one row was updated, you have the seat; if zero, someone else does. Second, **pay**, and confirm the sale only if you still own a valid hold. Third, as the last line of defence, a **unique constraint** on (show, seat) in the bookings table makes a double sale impossible even if every other check fails. And the payment call carries an idempotency key, so a retry never charges twice.

These bugs don't show up when one tester clicks one button. They appear only under real concurrency, which is why the lab replays races and retries against your code.

### Key points

1. Open: a hot menu key melts Redis, and two fans buy one seat.
2. At scale, the cache is the system.
3. A stampede in slow motion → single-flight, stale-while-revalidate, TTL jitter (600 ± 60 s).
4. Hot key at 500,000 reads/s → local in-process cache (1–5 s TTL), key copies, edge caching.
5. The lost-update race animated as two transactions side by side (10 → 9, 9).
6. The isolation-level ladder (read committed → repeatable read → serializable). Read committed, Postgres's default, doesn't stop lost updates. Write skew with the doctors-on-call example.
7. Lost-update fixes: atomic update, row lock, optimistic concurrency.
8. Double booking: hold → pay → sold, with the 5-minute expiry, "1 row = you have it, 0 = taken", the unique constraint as the final guard, and idempotency keys on payment.
9. Close: these anomalies are invisible in single-user tests → the seat-booking lab replays races.

### Already known to the viewer

- From Foundations: cache-aside, TTL, stampedes, single-flight and jitter (basic), hot keys, ACID transactions, idempotency keys.
- From V3: hot keys and in-process caches; consistent hashing spreads keys, not load.
- From V4: optimistic writes ("write only if the version still matches") appear here as a fix.

### Out of scope

- CDC-driven invalidation, versioned keys and the delete-on-write race with leases.
- What to do when the whole cache cluster fails (warm-up, throttling misses).
- CDN purge APIs.
- B-tree vs LSM-tree storage engines.
- Phantom reads and non-repeatable reads in detail (name them on the ladder at most).
- Flash-sale waiting rooms (one sentence at most).

### Glossary

| Term | Meaning |
| --- | --- |
| Stampede | Many requests missing on one expired key at once and hitting the database |
| Single-flight | Only one request rebuilds a key; others wait for its result |
| Stale-while-revalidate | Serving the old value while one background refresh runs |
| TTL jitter | Adding randomness to expiry times, e.g. 600 ± 60 s |
| Hot key | A key read or written far more than any other |
| Local (in-process) cache | A small cache in each app server's memory, with a very short TTL |
| Lost update | Two read-modify-write cycles overlap and one overwrites the other |
| Isolation level | How much concurrent transactions are protected from seeing each other's effects |
| Read committed | You only read committed data; PostgreSQL's default |
| Serializable | Transactions behave as if run one after another; the strongest level |
| Write skew | Two transactions each check a rule, then write different rows, together breaking the rule |
| Optimistic concurrency | Write only if the version you read is unchanged; retry on conflict |
| Conditional update | An UPDATE with a WHERE clause that succeeds only if the row is still in the expected state |
| Seat hold | A temporary claim on a seat that expires, e.g. after 5 minutes |
| Unique constraint | A database rule that rejects a second row with the same values, e.g. (show, seat) |

---

## V10. Geo-Indexing and Search Pipelines

- **Title (exact):** Geo-Indexing and Search Pipelines
- **Full articles:** [advanced/articles/17-geo-and-search.md](../advanced/articles/17-geo-and-search.md) (main) and [18-probabilistic.md](../advanced/articles/18-probabilistic.md) (Bloom filter teaser only)
- **Target length:** 6–8 minutes
- **Arc:** "riders within 2 km" across 160,000 moving riders → cells, 8 neighbours and a distance filter; Redis with expiry → remembering "have I seen this?" across billions of items → Bloom filters

### Article

When a restaurant accepts an order, dispatch needs "free riders within 2 km". There are 160,000 riders, each sending their position every 4 seconds: about 40,000 updates per second. This sounds like a database query. At this scale, it's a design problem.

The plain SQL version computes the distance from the restaurant to **every** rider, on every query. An index on latitude alone doesn't help much, because it finds a thin horizontal stripe across the whole country. What you need is an index that groups **nearby points together**.

The idea is to cut the map into **cells** and give each cell an id. With **geohash**, the cells are rectangles and the id is a string where a shared prefix means "nearby", so it works in any key-value store. With **H3**, the cells are hexagons, and every neighbouring cell's centre is the same distance away, which is useful for delivery estimates and surge pricing.

So the search becomes: find the restaurant's cell and look up the riders in it. But here's the trap. A rider can be 100 metres away, just across the cell's border, in a different cell. Searching only "my cell" misses them. So you search the cell **and its 8 neighbours**, a 3 × 3 block (6 neighbours for hexagons), and then filter the results by real distance. Choose a cell size about the size of your search radius, so the 9 cells always cover it.

Where do live positions live? You store only the **latest** position per rider: Redis has geo commands built for this, or you keep a map from cell to rider ids. Each entry expires after about 60 seconds, so riders who go offline simply disappear. You don't write every GPS ping into Postgres; the stream goes to Kafka for history and analytics instead. And because phones send updates late, you keep a timestamp per rider and ignore any update older than the one you have.

Restaurant search has its own pipeline. Postgres is the source of truth. Change data capture streams every change through Kafka to an indexer, which writes to Elasticsearch, and the search API reads from there. Sometimes you need to rebuild the whole index, for example after changing how text is analysed. You build a new index, `restaurants_v8`, in the background, and then point the alias `restaurants` at it in one step. This is an **alias swap**, and searches never see downtime. Because search can be seconds behind, the app still checks "open now" in the database at order time.

One more problem is coming. Some questions are just "have I seen this before?" across billions of items: a web crawler checking 5 billion URLs, or a lookup for an id that doesn't exist. Storing every item takes huge amounts of memory. A **Bloom filter** answers "definitely not" or "maybe" from a small array of bits, and the next article shows how.

### Key points

1. Open: "riders within 2 km" across 160,000 riders sending 40,000 updates/s.
2. Why plain SQL struggles: distance to everyone; a latitude index gives a stripe.
3. Cells: geohash (rectangles, shared prefix ≈ nearby) vs H3 (hexagons, equal-distance neighbours).
4. Show three searches: scan everyone (too slow) → my cell only (misses a rider across the border) → 3 × 3 cells plus a real-distance filter. Cell size ≈ search radius.
5. Live locations: latest position only, 60-second expiry so offline riders vanish, GPS history to Kafka not Postgres, ignore out-of-order updates.
6. The search pipeline: Postgres → CDC → Kafka → indexer → Elasticsearch; an alias swap for zero-downtime reindexing; verify "open now" in the database.
7. Close with the Bloom-filter teaser: bits filling up, "definitely not" vs "maybe" → the next article and the geo-and-Bloom lab.

### Already known to the viewer

- From Foundations: inverted index, change data capture, dual writes, "don't trust the index for final decisions", typeahead basics.
- From V6: Kafka topics and partitions.
- From Foundations: Redis as a fast key-value store, TTLs.

### Out of scope

- S2, quadtrees and R-trees (one line at most).
- Ranking algorithms and personalisation.
- How a Bloom filter works inside (k hashes, false-positive maths). That's the next article.
- HyperLogLog and count-min sketch.
- Rider matching, ETAs and surge pricing (the case study).
- Typeahead at scale.

### Glossary

| Term | Meaning |
| --- | --- |
| Geo-index | An index that groups nearby points together |
| Cell | One region of a map grid, with an id |
| Geohash | Rectangular cells named by strings where a shared prefix means nearby |
| H3 | A hexagonal cell system where every neighbour is the same distance away |
| Neighbour cells | The 8 cells around a square cell (6 around a hexagon) |
| Distance filter | Checking real distance after the cell lookup |
| Live location | A rider's latest position only, not the history |
| Out-of-order update | A GPS update older than one already stored; ignored |
| Search pipeline | Database → CDC → stream → indexer → search engine |
| Alias swap | Pointing a search alias at a freshly built index in one step |
| Bloom filter | A compact bit array that answers "definitely not seen" or "maybe seen" |

---

## V11. Security at Scale: Tokens, Zero Trust and Webhooks

- **Title (exact):** Security at Scale: Tokens, Zero Trust and Webhooks
- **Full article:** [advanced/articles/19-security-at-scale.md](../advanced/articles/19-security-at-scale.md)
- **Target length:** 7–9 minutes
- **Arc:** a stolen refresh token, a compromised pod and a fake "payment captured" → code + PKCE, rotation with reuse detection, mTLS and HMAC webhooks → how do we know it's all working? → SLOs

### Article

Three attacks hit the food-delivery app in one week. A customer's refresh token is stolen from their phone. One internal service, a "pod", is compromised and starts calling other services. And someone sends a fake "payment captured" message to your payments webhook, hoping you'll ship food that was never paid for. At scale, security problems are distributed-systems problems.

First, how users sign in. **OAuth 2.0** is **delegated authorization**: it lets an app get limited access to an API on a user's behalf without seeing their password. **OpenID Connect** (OIDC) adds **authentication** on top: an ID token that says who the user is, as in "Sign in with Google".

The flow for web and mobile apps is **Authorization Code with PKCE**. The app creates a random secret, the **code verifier**, and sends only its hash to the identity provider. The user logs in and consents, and the provider redirects back with a short-lived **code**. The app exchanges the code, together with the original verifier, for tokens. Because only the real app knows the verifier, a stolen code is useless to anyone else. The app receives an access token that lasts about 15 minutes and a refresh token.

Now the stolen refresh token. The fix is **rotation with reuse detection**. Every time a refresh token is used, the server issues a new one and marks the old one as used. If a used token is ever presented again, someone has a copy. The server can't tell which party is the thief, so it **revokes the whole token family** and forces a fresh login. The thief is locked out.

Next, the compromised pod. "Inside the firewall means trusted" fails the moment one service is broken into. **Zero trust** means every call is authenticated and authorised, even inside the network. With **mTLS**, both sides of a connection present certificates, so every service proves its identity; a service mesh issues and rotates these certificates automatically. Then **service-level authorization** says, for example, that the payments service only accepts calls from orders and refunds. The compromised pod can't move sideways into payments. And every credential gets **least privilege**: only the access it needs.

Then the fake webhook. Webhooks hit a public URL, so verify every one. First, check the **signature**: the provider computes an **HMAC**, a keyed hash, over the timestamp and body using a secret only you and the provider share; you recompute it and compare. A forged message fails. Second, check the **timestamp** is within about 5 minutes, which blocks someone replaying an old, genuine webhook. Third, **dedupe by event id**, because providers retry, and answer 200 to duplicates. Then queue the work and respond quickly.

Finally, sensitive data at rest uses **envelope encryption**. Data is encrypted with a data key, and that data key is encrypted with a master key that never leaves a key-management service (KMS). Rotation and auditing happen in one place.

With all this in place, a new question appears: how do you know any of it, or the rest of the system, is actually working for users? That's operating at scale.

### Key points

1. Open with the three attacks: stolen refresh token, compromised pod, fake "payment captured" webhook.
2. OAuth 2.0 (delegated authorization) vs OIDC (authentication with an ID token). Keep them clearly apart.
3. The Authorization Code + PKCE dance, step by step, and why a stolen code is useless without the verifier.
4. Refresh rotation with reuse detection: show a thief replaying an old token → the whole family revoked.
5. Zero trust: mTLS identities, service-level authorization and least privilege. Show lateral movement from a compromised pod being blocked.
6. Webhook verification: an HMAC signature (forgery rejected), a 5-minute timestamp window (replay rejected), event-id dedupe, async processing.
7. Envelope encryption with a KMS, in one step.
8. Close: how do we know it's all working? → SLOs, burn rates and canaries.

### Already known to the viewer

- From Foundations: authentication vs authorization, sessions vs JWTs, access and refresh tokens, 401 vs 403, IDOR, TLS, password hashing, secrets managers.
- From V5: idempotency and dedupe as a pattern.

### Out of scope

- Client-credentials and deprecated grants (one line at most).
- SPIFFE, OPA and mesh policy syntax.
- Multi-tenant isolation and row-level security.
- Cryptography maths (how HMAC or SHA-256 work inside).
- Rate limiting and DDoS.
- Specific identity providers' setup.

### Glossary

| Term | Meaning |
| --- | --- |
| OAuth 2.0 | Delegated authorization: an app gets limited API access on a user's behalf |
| OpenID Connect (OIDC) | Authentication on top of OAuth, with an ID token saying who the user is |
| Identity provider (IdP) | The service where users log in and tokens are issued |
| Authorization code | A short-lived code the app exchanges for tokens |
| PKCE | Proof that the app exchanging the code is the one that started the login, via a code verifier |
| Code verifier | A random secret the app keeps; only its hash is sent at the start |
| Refresh-token rotation | Every refresh returns a new refresh token and marks the old one used |
| Reuse detection | If a used refresh token appears again, revoke the whole token family |
| Zero trust | No call is trusted by network location; every call is authenticated and authorised |
| mTLS | Mutual TLS: both sides present certificates to prove identity |
| Lateral movement | An attacker moving from one compromised service to others |
| Least privilege | Every credential has only the access it needs |
| Webhook | An HTTP call from another company notifying you of an event |
| HMAC signature | A keyed hash over the message that proves it came from someone with the shared secret |
| Replay attack | Resending a genuine old message |
| Envelope encryption | Data encrypted with a data key, which is itself encrypted by a master key held in a KMS |

---

## V12. Operating at Scale: SLOs, Burn Rates and Canaries

- **Title (exact):** Operating at Scale: SLOs, Burn Rates and Canaries
- **Full article:** [advanced/articles/20-operating-at-scale.md](../advanced/articles/20-operating-at-scale.md)
- **Target length:** 7–9 minutes
- **Arc:** pages at 3 a.m. for nothing, and a real outage missed → user-centric SLIs, multi-window burn-rate alerts and automated canary analysis → put it all together in the case study

### Article

The on-call engineer is woken at 3 a.m. because a server's CPU crossed 80%, and nothing was wrong for users. A week later, checkout fails for 4% of customers for two hours, and no alert fires at all. The alerts are both too noisy and too slow.

At scale, "is it up?" isn't a yes-or-no question. Some users are always seeing errors somewhere. Operating well means deciding how much unreliability is acceptable, alerting only when that line is threatened, and shipping changes in ways that can't hurt many users.

Start by measuring what users experience. An **SLI** is good events divided by valid events. For placing an order: the share of order requests that succeed in under 1 second, with an SLO of 99.9% over 30 days. For browsing menus: the share of menu loads under 300 ms, with an SLO of 99%. Measure as close to users as you can, such as load-balancer logs, not CPU graphs.

A 99.9% SLO over 30 days allows 0.1% bad: about 43 minutes' worth. That allowance is the **error budget**. Think of it as a fuel tank for the month. The **burn rate** is how fast you're using it: the error rate divided by (1 − SLO). With a 99.9% SLO, an error rate of 0.1% is a burn rate of 1, which uses exactly the whole budget by the end of the 30 days. An error rate of 1.44% is a burn rate of 14.4, which empties a 30-day budget in about 2 days.

Single-threshold alerts fail both ways: page on every blip, or notice hours later. The fix is **multi-window, multi-burn-rate** alerting. Page if the burn rate is above 14.4 over the last hour **and** over the last 5 minutes. That means 2% of the monthly budget gone in an hour, and still happening. Page if it's above 6 over 6 hours and over 30 minutes. Open a ticket, not a page, if it's above 1 over 3 days and 6 hours: a slow leak. The long window says "this is significant". The short window says "this is still happening", so the alert clears quickly once you've fixed it.

Now deploys. A canary only protects you if someone judges it, so **automated canary analysis** does the judging. It compares the canary with a **baseline**, the old version running at the same time on the same traffic, not with yesterday, because traffic patterns differ. If there isn't enough traffic to judge yet, wait. If the canary's error rate is clearly worse, for example more than twice the baseline plus a small margin, roll back. If its p99 latency is more than about 1.2 times the baseline, roll back. Otherwise, promote it to the next stage.

Database changes still follow **expand, migrate, contract** across separate releases, with backfills run in small, throttled batches that can resume.

When an incident does happen, give people clear roles: an **incident commander** who coordinates, someone on **communications** and status updates, and people on **operations**. Mitigate first (roll back, fail over, shed load), and understand it later in a **blameless postmortem** with tracked action items.

You now have every piece. The next video puts them together by following one food order from tap to doorstep.

### Key points

1. Open: a 3 a.m. page for nothing, then a real outage that nobody was paged for.
2. "Up" isn't yes/no; decide how much unreliability is acceptable.
3. SLI = good ÷ valid events, measured near users. Two journey examples with their SLOs.
4. Error budget as a fuel gauge (99.9% over 30 days ≈ 43 min). Map the analogy back.
5. Burn rate = error rate ÷ (1 − SLO). Show burn rate 1 vs 14.4 (≈ 2 days to empty).
6. Multi-window alerting: the two page rules and the ticket rule. Long window = significant, short window = still happening. Animate both windows deciding page or no page.
7. Automated canary analysis against a concurrent baseline: wait / roll back on errors (> 2× + margin) / roll back on p99 (> 1.2×) / promote.
8. Expand-migrate-contract as a one-line callback; incident roles and mitigate-first.
9. Close: hand off to the case study, which follows one order through everything.

### Already known to the viewer

- From Foundations: SLI/SLO/SLA terms, golden signals, symptom-based alerts, alert fatigue, canary deploys, automatic rollback, expand and contract.
- From the availability-maths article: error budgets and the 43-minute figure.
- From V8: load shedding and failover as mitigations.

### Out of scope

- Tracing details: sampling, exemplars and context propagation through Kafka.
- Tool names and configuration (Argo Rollouts, Flagger, Prometheus rules).
- Online migration tools.
- Feature flags in depth.
- Status-page tooling and postmortem templates.

### Glossary

| Term | Meaning |
| --- | --- |
| SLI | Good events ÷ valid events for one user journey |
| SLO | The target for an SLI over a window, e.g. 99.9% over 30 days |
| Error budget | The allowed share of bad events in the window, e.g. ~43 min per 30 days at 99.9% |
| Burn rate | How fast the error budget is being used: error rate ÷ (1 − SLO) |
| Multi-window alert | An alert that fires only when both a long and a short window exceed the burn-rate threshold |
| Page vs ticket | Wake someone now vs fix it during working hours |
| Automated canary analysis | Software that compares a canary with a baseline and decides to promote or roll back |
| Baseline | The old version running at the same time, used for comparison |
| Promote | Move a canary to the next traffic stage |
| Incident commander | The person who coordinates an incident response |
| Mitigate | Stop the user impact first (roll back, fail over, shed load) |
| Blameless postmortem | A review of an incident that looks for causes in systems, not people |

---

## V13. Case Study: One Food-Delivery Order

- **Title (exact):** Case Study: One Food-Delivery Order
- **Full article:** [advanced/articles/22-case-study.md](../advanced/articles/22-case-study.md)
- **Target length:** 8–10 minutes
- **Arc:** follow order #HYD-48213 from tap to doorstep, with one failure drill per area in the problem → fix style → hand off to the capstone lab

### Article

Order **#HYD-48213**: one chicken dum biryani, ₹349, paid by UPI, on a Friday at 8 pm in Hyderabad. Follow it from tap to doorstep and you'll meet every idea in both courses. The numbers are estimates, and the design reflects common industry choices, not any real company's internals.

First, the scale it lives in. The app has about 20 million daily users. It handles 3 million orders a day, which averages about 35 per second but peaks around 400 per second at dinner. Menus, search and tracking add up to about 30,000 reads per second at peak. 160,000 riders send GPS every 4 seconds: about 40,000 updates per second. Menus are served from cache about 97% of the time.

The customer taps "Place order". The request goes through DNS, the CDN, a layer-7 load balancer and an API gateway that checks the token and the rate limit. It reaches the order service carrying an idempotency key. Pricing is called over gRPC with a 300 ms timeout. Then an orchestrated saga starts: charge ₹349 by UPI, then wait up to 3 minutes for the restaurant to accept. Once accepted, dispatch finds a nearby free rider. Every state change is published through the outbox to Kafka, keyed by order id, for notifications, analytics and loyalty. The rider's GPS flows through Kafka to a latest-position store and over a WebSocket to the customer's map. Picked up, delivered, and the saga completes.

At every step, something can fail, and each failure has a drill.

**Getting the request in.** At 8 pm, one availability zone loses power, and the other two absorb the load, because services are stateless and run with about 50% headroom at peak. The customer's phone switches from Wi-Fi to mobile data and retries; the same idempotency key returns the original order instead of a second one. A pod with a memory leak slows down; outlier detection ejects it, and calls retry on healthy pods.

**Reading data.** The most popular restaurant's menu key expires at peak, and single-flight lets one request rebuild it. A lagging replica hides the brand-new order from the customer, so read-your-writes sends them to the primary for 5 seconds. A restaurant that closed a minute ago still shows in search, so the app checks the live "open" flag before ordering.

**Keeping the order moving.** The restaurant never accepts. The 3-minute timer fires, and the saga refunds the payment, cancels the order and sends an apology coupon. The SMS provider slows down, so its consumer lag grows, but other consumers are unaffected and SMS workers scale on lag. The offers service slows down, and a 300 ms timeout falls back to "no offer" instead of blocking checkout.

**Protecting and operating it.** A whole region fails, and a warm standby takes over through DNS failover, losing under a minute of data and recovering in under 15 minutes, as drilled every quarter. Someone edits the order id in the URL, and the ownership check returns 403. A new release breaks a payment path, but the canary exposed only 5% of users, and automatic rollback reverts it in about 3 minutes.

One deep dive shows how the parts combine: dispatching the rider. Riders' latest positions live in Redis, grouped by H3 cell and expiring after 60 seconds, with older GPS updates ignored. When the restaurant accepts, dispatch looks up the restaurant's cell and its neighbours, filters by real distance within 3 km, drops busy riders, and ranks by estimated travel time, not straight-line distance. It offers the job to the best rider with a 20-second timeout and moves to the next on a decline. The assignment is a conditional update that succeeds only if the rider isn't already busy, so two orders can never claim the same rider.

And the money path. The idempotency key means the customer is charged at most once per tap. The saga records every step, so a crash resumes instead of starting over. The payment provider's verified webhook is the source of truth for "captured", and a nightly reconciliation job compares the ledger with the provider's settlement report.

In the capstone lab, you build the core of this yourself: idempotent order creation, the restaurant timer with refunds, and a dispatcher that assigns the nearest free rider while ignoring out-of-order GPS.

### Key points

1. Open with the order: #HYD-48213, chicken dum biryani, ₹349, UPI, Friday 8 pm, Hyderabad. Say that the numbers are estimates, not any company's real internals.
2. The scale in one beat, each number with its meaning: 20M daily users; ~400 orders/s at peak; ~30,000 reads/s; ~40,000 GPS updates/s; 97% menu cache hits.
3. The journey from tap to delivered, as one continuous path (gateway → idempotency key → saga → dispatch → outbox/Kafka → GPS over WebSocket → delivered).
4. The twelve failure drills, grouped into four groups of three (getting in; reading data; keeping the order moving; protecting and operating), each in problem → fix form. Don't read them as a flat list.
5. Deep dive, rider dispatch: H3 cells with 60 s expiry → neighbours plus a 3 km filter → rank by ETA → 20 s offer → a conditional update so no double assignment.
6. Deep dive, the money path: idempotency key, the persisted saga, the webhook as source of truth, nightly reconciliation.
7. Close: what the viewer can now do (trace any request through a full design and name each failure and fix), then hand off to the capstone lab.

### Already known to the viewer

- Everything in both courses: Foundations building blocks; CAP, consistent hashing, quorums, sagas and the outbox, streams, architecture, resilience, data at scale, geo, security and operations; the senior interview playbook.

### Out of scope

- New concepts. Every idea here was taught earlier; the video connects them and doesn't re-teach them.
- Surge pricing maths (one line at most).
- The 15 classic interview questions (the next article).
- Real company names or claims about any company's actual architecture.
- Code or lab solutions.

### Glossary

| Term | Meaning |
| --- | --- |
| Failure drill | A planned "what if this breaks?" scenario with its expected response |
| Headroom | Spare capacity kept free so the system survives losing part of it |
| Outlier ejection | Removing a server from rotation because it's slower or failing more than its peers |
| Warm standby | A scaled-down full copy of the system running in another region |
| H3 cell | A hexagonal map cell used to group nearby riders |
| Dispatch | Assigning a rider to an order |
| Conditional update | An update that only succeeds if the row is still in the expected state (rider not busy) |
| Source of truth | The system whose record is final, e.g. the payment provider's webhook for "captured" |
| Reconciliation | Comparing your ledger with the provider's settlement report to catch mismatches |
| Blast radius | How many users one failure or bad release can affect |
