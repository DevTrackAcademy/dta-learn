// System Design: Intermediate to Senior (Level 2). Course seed for DevTrackAcademy Learn.
//
// Registered in content/courses.ts. Articles are Markdown in ./articles (shared loader from
// content/github-foundations/load-article.ts). Labs: labs/sd2-*. Sessions: ./sessions.ts.
// See ../COURSE-PLAN.md for the outline, the verification mix and the video scripts.

import { join } from "node:path";
import type { SeedCourse } from "../../courses";
import { loadArticle } from "../../github-foundations/load-article";
import {
  practiceArchitecture,
  practiceConsensus,
  practiceDataAtScale,
  practiceGeoProbabilistic,
  practiceOperations,
  practicePartitioning,
  practiceResilience,
  practiceSecurityScale,
  practiceSeniorInterview,
  practiceStreams,
  practiceTradeoffs,
  practiceTransactions,
} from "./sessions";

const DIR = join(process.cwd(), "content", "system-design", "advanced", "articles");
const article = (file: string) => loadArticle(DIR, file);

export const systemDesignAdvanced: SeedCourse = {
  slug: "system-design-intermediate-to-senior",
  title: "System Design: Intermediate to Senior",
  subtitle: "Distributed-systems trade-offs, failure modes and the deep dives senior interviews expect.",
  description: `Go past the building blocks and into the parts of a design that decide whether it survives: data spread across machines that disagree, transactions that span services, streams that fan out to millions, and failures that feed on themselves.

**What you'll do**

- Reason with **CAP/PACELC**, availability maths and error budgets, and code the calculator
- Build a **consistent-hash ring**, a **quorum store with read repair**, **vector clocks**, a **saga orchestrator**, a **feed with celebrity fan-out**, an **event-sourced wallet**, a **circuit breaker**, **seat holds without double booking**, a **geo index + Bloom filter**, **webhook verification with token rotation** and **SLO burn-rate alerts**, all graded by hidden tests
- Tune live simulations: grow a hash ring, pick quorums, size Kafka partitions, stop a retry storm
- Trace one food-delivery order through every idea, then build its core as a server-verified capstone
- Practise the senior interview playbook on 15 classic questions

**Prerequisites:** System Design Foundations (or equivalent experience) and comfortable Python.`,
  level: "advanced",
  tags: ["system-design", "distributed-systems", "architecture", "backend", "interviews", "senior"],
  skills: [
    "Distributed systems",
    "Consistency and consensus",
    "Partitioning and sharding",
    "Sagas and idempotency",
    "Event streaming",
    "Resilience engineering",
    "Disaster recovery",
    "Concurrency control",
    "Geo-indexing",
    "Security architecture",
    "SLOs and progressive delivery",
    "Senior system design interviews",
  ],
  hours: 13,
  isFree: false,
  pricePaise: 79900,
  sections: [
    // ───────────────────────────────── 1
    {
      title: "Trade-offs That Drive Every Design",
      description: "How seniors think, CAP and PACELC, the consistency spectrum, availability maths and error budgets.",
      items: [
        { kind: "article", title: "Welcome: how senior engineers think", summary: "What changes at the senior level, and the course map.", preview: true, minutes: 5, blocks: article("01-welcome.md") },
        { kind: "article", title: "CAP, PACELC and the consistency spectrum", summary: "What a partition forces you to choose, per feature.", preview: true, minutes: 9, blocks: article("02-cap-pacelc.md") },
        { kind: "article", title: "Availability maths and error budgets", summary: "Series, parallel, nines and the error-budget policy.", minutes: 8, blocks: article("03-availability-math.md") },
        { kind: "lab", title: "Lab: Availability maths for real architectures", summary: "Series and parallel availability, downtime, and error budgets.", lab: "sd2-availability-math", minutes: 20 },
        practiceTradeoffs,
        {
          kind: "quiz", title: "Quiz: Trade-offs", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What does the **P** in CAP force you to decide?", options: ["Whether to use partitions in your database", "During a network partition, whether to stay consistent (refuse) or available (answer, maybe stale)", "How many partitions a Kafka topic has", "Whether to pay for premium networking"], correct: [1], explanation: "Partitions happen; CAP describes the choice you make while one lasts." },
            { type: "single", prompt: "PACELC adds which everyday trade-off, even with **no** partition?", options: ["Cost vs speed", "Latency vs consistency", "Security vs usability", "Reads vs writes"], correct: [1], explanation: "Waiting for replicas to agree costs latency on every request." },
            { type: "code_output", prompt: "Three services in series, each 99.9% available. Path availability as a percentage with 2 decimals?", code: "a = 0.999 ** 3\nprint(f\"{a * 100:.2f}\")", codeLanguage: "python", accepted: ["99.70", "99.7"], explanation: "0.999³ ≈ 0.997: each hop costs a little." },
            { type: "single", prompt: "Which consistency model is enough for \"a user always sees their own profile edits immediately\"?", options: ["Linearizable everywhere", "Read-your-writes", "Eventual only", "Causal across all users"], correct: [1], explanation: "Only the writer needs it, so read-your-writes is cheaper than global strong consistency." },
            { type: "single", prompt: "Why are 4-node consensus clusters rarely used?", options: ["Raft needs exactly 3 nodes", "A 4th node doesn't increase failure tolerance over 3 (both tolerate 1) but adds cost and latency", "4 nodes can't elect a leader", "They're too fast"], correct: [1], explanation: "Majority of 4 is 3, so still only 1 failure tolerated." },
            { type: "single", prompt: "An SLO of 99.9% over 30 days gives an error budget of about…", options: ["4 minutes", "43 minutes", "7 hours", "1 day"], correct: [1], explanation: "0.001 × 43,200 min = 43.2 min." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 2
    {
      title: "Partitioning",
      description: "Consistent hashing and virtual nodes, shard keys, hot keys and shards, cross-shard queries and rebalancing.",
      items: [
        { kind: "article", title: "Consistent hashing", summary: "Why modulo hashing reshuffles everything, and how a ring with virtual nodes doesn't.", minutes: 8, blocks: article("04-consistent-hashing.md") },
        { kind: "article", title: "Sharding at scale", summary: "Shard keys, strategies, hot keys, cross-shard queries and rebalancing.", minutes: 9, blocks: article("05-sharding.md") },
        { kind: "lab", title: "Lab: Build a consistent-hash ring", summary: "Ring lookups with bisect, virtual nodes, and measuring moved keys.", lab: "sd2-consistent-hashing", minutes: 30 },
        practicePartitioning,
        {
          kind: "quiz", title: "Quiz: Partitioning", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Growing from 4 to 5 cache nodes with `hash(key) % N`, roughly what share of keys move?", options: ["~20%", "~50%", "~80%", "~100%"], correct: [2], explanation: "A key stays only if hash % 4 == hash % 5: about 1 in 5." },
            { type: "single", prompt: "With consistent hashing, adding the 5th node moves about…", options: ["1/5 of the keys", "4/5 of the keys", "All keys", "None"], correct: [0], explanation: "Only the arcs the new node takes over move." },
            { type: "single", prompt: "What do virtual nodes fix?", options: ["Hot keys", "Uneven key distribution from random arc sizes", "Replication lag", "Network partitions"], correct: [1], explanation: "Many points per server average out arc sizes. Hot keys need other fixes." },
            { type: "single", prompt: "Why is `created_at` a bad shard key on its own?", options: ["Dates are too long", "All new writes land on the newest shard (a hot spot)", "Dates can't be hashed", "It's not unique"], correct: [1], explanation: "Time-ordered keys concentrate writes; hash or prefix them." },
            { type: "single", prompt: "A query needs data from every shard on the user-facing hot path. Best long-term fix?", options: ["Scatter-gather every time", "Denormalise or build a read model (e.g. via CDC) shaped for that query", "Add more shards", "Use 2PC"], correct: [1], explanation: "Keep hot-path queries single-shard; serve cross-cutting views from a purpose-built model." },
            { type: "single", prompt: "Why pre-split into many logical partitions (e.g. 1,024 on 8 nodes)?", options: ["To use more disk", "So rebalancing moves whole partitions instead of re-hashing individual rows", "Because Postgres requires it", "To make joins faster"], correct: [1], explanation: "Moving a partition is cheap and incremental; re-hashing rows is not." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 3
    {
      title: "Replication and Consensus",
      description: "Leaders and followers, quorums, Raft, split brain and fencing, logical clocks and unique IDs.",
      items: [
        { kind: "article", title: "Quorums, leaders and Raft", summary: "Sync vs async replication, R + W > N, Raft, split brain and fencing.", minutes: 10, blocks: article("06-quorums-consensus.md") },
        { kind: "article", title: "Time, order and IDs", summary: "Why wall clocks lie; Lamport and vector clocks; CRDTs; Snowflake IDs.", minutes: 8, blocks: article("07-time-order-ids.md") },
        { kind: "lab", title: "Lab: Quorums, read repair and vector clocks", summary: "A Dynamo-style store with W/R quorums and read repair, plus clock comparison.", lab: "sd2-quorum-and-clocks", minutes: 35 },
        practiceConsensus,
        {
          kind: "quiz", title: "Quiz: Replication and consensus", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "With N = 3 replicas, which W and R guarantee a read sees the latest write **and** tolerate one replica being down?", options: ["W=1, R=1", "W=3, R=1", "W=2, R=2", "W=1, R=3"], correct: [2], explanation: "R + W = 4 > 3, and neither needs all three replicas." },
            { type: "single", prompt: "What do fencing tokens prevent?", options: ["Slow reads", "A paused former lock holder or leader writing after its lease expired", "Network partitions", "Hot keys"], correct: [1], explanation: "Storage rejects writes carrying a token older than one it has seen." },
            { type: "single", prompt: "Vector clocks {a:2, b:1} and {a:1, b:2} are…", options: ["Ordered: the first is newer", "Ordered: the second is newer", "Concurrent", "Equal"], correct: [2], explanation: "Each is ahead on a different node, so neither saw the other." },
            { type: "single", prompt: "Why not order events from different servers by wall-clock timestamp?", options: ["Timestamps are too large", "Clocks drift and jump, so \"later\" timestamps can belong to earlier events", "Databases can't store timestamps", "It's too slow"], correct: [1], explanation: "Use logical clocks, sequence numbers from one source, or consensus." },
            { type: "single", prompt: "In Raft, when is a log entry **committed**?", options: ["When the leader writes it", "When a majority of nodes have stored it", "When all nodes have stored it", "After 5 seconds"], correct: [1], explanation: "A majority guarantees the entry survives leader changes." },
            { type: "single", prompt: "Why are time-sortable IDs (Snowflake, UUIDv7) better than random UUIDv4 as primary keys in B-tree tables?", options: ["They're shorter", "New rows append to the end of the index instead of landing in random pages, and \"latest N\" becomes a range scan", "They're more secure", "They can't collide"], correct: [1], explanation: "Random inserts fragment B-trees and hurt cache locality." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 4
    {
      title: "Transactions Across Services",
      description: "2PC vs sagas, orchestration vs choreography, the transactional outbox, idempotency and distributed locks.",
      items: [
        { kind: "article", title: "2PC, sagas and the outbox", summary: "Keeping a multi-service order correct without a global transaction.", minutes: 10, blocks: article("08-distributed-transactions.md") },
        { kind: "article", title: "Idempotency, exactly-once and distributed locks", summary: "Building exactly-once effects, and why locks need fencing.", minutes: 8, blocks: article("09-idempotency-locks.md") },
        { kind: "lab", title: "Lab: An orchestrated saga for food orders", summary: "Reverse-order compensations, retries for transient failures, idempotent runs.", lab: "sd2-saga-orchestrator", minutes: 30 },
        practiceTransactions,
        {
          kind: "quiz", title: "Quiz: Transactions across services", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "In a saga, step 3 of 4 fails permanently. What runs?", options: ["Compensations for steps 1, 2 and 3", "Compensations for steps 2 then 1 (newest first)", "A global rollback", "Nothing"], correct: [1], explanation: "Only completed steps are undone, in reverse order." },
            { type: "single", prompt: "The DB commit succeeded but publishing the event failed. Standard fix?", options: ["Publish first, then commit", "Transactional outbox: write the event in the same transaction; a relay publishes it", "Retry the publish once", "Use a bigger Kafka cluster"], correct: [1], explanation: "State and event become atomic; publishing is at-least-once." },
            { type: "single", prompt: "Kafka's exactly-once semantics cover which case?", options: ["Sending an email exactly once", "Read from Kafka → process → write to Kafka, within Kafka transactions", "Charging a card exactly once", "Writing to any external database exactly once"], correct: [1], explanation: "Side effects outside Kafka still need idempotency." },
            { type: "single", prompt: "A Redis lock (SET NX PX) is fine when…", options: ["Two workers doing the job would corrupt money", "Duplicate work is merely wasteful (e.g. rebuilding a cache entry)", "You need strict correctness across regions", "Never"], correct: [1], explanation: "For correctness, use consensus-backed leases plus fencing tokens, or design for idempotency." },
            { type: "single", prompt: "Orchestration vs choreography: which gives one place to see a complex flow with timers and compensations?", options: ["Choreography", "Orchestration", "Neither", "Both equally"], correct: [1], explanation: "An orchestrator (Temporal, Step Functions) holds the flow's state and logic." },
            { type: "multiple", prompt: "Which make a queue consumer idempotent? (Choose two.)", options: ["Recording processed message ids in the same transaction as the effect", "Upserts keyed by a natural id", "Processing messages faster", "Committing the offset before processing"], correct: [0, 1], explanation: "Both make a second delivery a no-op. Committing first risks loss, not duplicates." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 5
    {
      title: "Streams and Event-Driven Systems",
      description: "Logs, partitions and consumer groups, ordering, lag, stream processing, fan-out, CQRS and event sourcing.",
      items: [
        { kind: "article", title: "Logs and streams", summary: "Partitions, keys, consumer groups, offsets, lag and processing.", minutes: 10, blocks: article("10-logs-and-streams.md") },
        { kind: "article", title: "Fan-out, CQRS and event sourcing", summary: "Push vs pull feeds, read models, and storing events instead of state.", minutes: 8, blocks: article("11-fanout-cqrs-es.md") },
        { kind: "lab", title: "Lab: News feed fan-out and the celebrity problem", summary: "Inboxes on write, then the hybrid that pulls celebrities at read time.", lab: "sd2-feed-fanout", minutes: 30 },
        practiceStreams,
        {
          kind: "quiz", title: "Quiz: Streams", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "All events of one order must be processed in order. What do you key them by?", options: ["A random UUID", "The order id", "The timestamp", "The event type"], correct: [1], explanation: "Same key → same partition → ordered." },
            { type: "single", prompt: "A topic has 6 partitions and the consumer group has 10 consumers. How many consumers are busy?", options: ["10", "6", "5", "1"], correct: [1], explanation: "One consumer per partition per group; 4 sit idle." },
            { type: "single", prompt: "What is consumer lag?", options: ["Network latency to Kafka", "How far a consumer group is behind the latest offset", "The time to start a consumer", "The size of a message"], correct: [1], explanation: "Alert on it, ideally in time units." },
            { type: "single", prompt: "A celebrity with 40M followers posts. Why not fan out on write?", options: ["Followers wouldn't see it", "It would mean 40M inbox writes for one post, delaying it and backing up the queue", "It's not allowed", "Reads would be slower"], correct: [1], explanation: "The hybrid pulls celebrities at read time instead." },
            { type: "single", prompt: "What's the main benefit of event sourcing?", options: ["Smaller storage", "A complete history: any past state can be rebuilt, and new read models built by replay", "No need for projections", "Strong consistency everywhere"], correct: [1], explanation: "The cost: snapshots, event versioning and projections." },
            { type: "single", prompt: "Late events from an offline phone should be counted in…", options: ["The window when they arrive (processing time)", "The window when they happened (event time), within the watermark's allowance", "No window", "A random window"], correct: [1], explanation: "Event time with watermarks gives correct windowed results." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 6
    {
      title: "Architecture at Scale",
      description: "Monoliths, modular monoliths, microservices and serverless; data ownership, BFFs, meshes and the strangler fig.",
      items: [
        { kind: "article", title: "From monolith to microservices, and the path between", summary: "Choosing an architecture by team and change patterns, and migrating safely.", minutes: 9, blocks: article("12-architecture.md") },
        { kind: "lab", title: "Lab: Event-source a wallet", summary: "Commands → events, replay with snapshots, and a CQRS read model.", lab: "sd2-event-sourcing", minutes: 30 },
        practiceArchitecture,
        {
          kind: "quiz", title: "Quiz: Architecture", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A 5-person startup is building its first product. Best starting architecture?", options: ["30 microservices", "A modular monolith", "Serverless functions for everything", "A service mesh"], correct: [1], explanation: "Simple to build and change, with seams to split later." },
            { type: "single", prompt: "What defines a **distributed monolith**?", options: ["Any system with more than 10 services", "Services that must be deployed together and share data or logic", "A monolith deployed in two regions", "Using Kubernetes"], correct: [1], explanation: "All the costs of distribution, none of the independence." },
            { type: "single", prompt: "What is the strangler fig pattern?", options: ["Rewriting the whole system at once", "Gradually routing one capability at a time to new services behind the same entry point", "Killing slow processes", "A caching strategy"], correct: [1], explanation: "Incremental, reversible migration." },
            { type: "single", prompt: "Microservices should integrate…", options: ["By reading each other's tables", "Through APIs and events, with each service owning its data", "Through a shared library of business logic", "By copying databases nightly"], correct: [1], explanation: "Data ownership keeps services independently deployable." },
            { type: "single", prompt: "A mobile home screen makes 38 calls to 9 services. Best fix?", options: ["Bigger phones", "A backend-for-frontend that aggregates, or a denormalised read model", "HTTP/1.1", "More microservices"], correct: [1], explanation: "Aggregate close to the client or precompute the view." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 7
    {
      title: "Resilience Engineering",
      description: "Retry storms and metastable failure, timeouts and deadlines, breakers, bulkheads, load shedding, and disaster recovery.",
      items: [
        { kind: "article", title: "Stopping failures from spreading", summary: "Retries, budgets, breakers, bulkheads, shedding and back-pressure.", minutes: 10, blocks: article("13-resilience-patterns.md") },
        { kind: "article", title: "Disaster recovery and multi-region", summary: "RPO/RTO, backups, pilot light to active-active, failover and game days.", minutes: 8, blocks: article("14-disaster-recovery.md") },
        { kind: "lab", title: "Lab: Circuit breaker and backoff with jitter", summary: "A sliding-window breaker with half-open trials, and full-jitter backoff.", lab: "sd2-circuit-breaker", minutes: 35 },
        practiceResilience,
        {
          kind: "quiz", title: "Quiz: Resilience", minutes: 7, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What is a metastable failure?", options: ["A failure that fixes itself", "A state where the system stays broken after the trigger is gone, because its own reactions (e.g. retries) keep it overloaded", "A disk failure", "A failure in one region only"], correct: [1], explanation: "Retries and timeouts can sustain overload long after the original fault." },
            { type: "single", prompt: "Why add **jitter** to exponential backoff?", options: ["To make retries faster", "To spread clients' retries in time so they don't arrive in synchronised waves", "To reduce the number of retries", "To encrypt retries"], correct: [1], explanation: "Synchronised retries hit a recovering service like a wave." },
            { type: "single", prompt: "A circuit breaker is HALF-OPEN and the trial call fails. Next state?", options: ["CLOSED", "OPEN (cooldown restarts)", "HALF-OPEN again immediately", "Removed"], correct: [1], explanation: "One failed trial sends it back to OPEN." },
            { type: "single", prompt: "RPO measures…", options: ["How long you can be down", "How much data you can afford to lose", "Requests per operation", "Replica placement"], correct: [1], explanation: "RTO is downtime; RPO is data loss." },
            { type: "single", prompt: "Under overload, what should load shedding drop first?", options: ["Checkout", "Low-priority work such as recommendations and analytics", "Login", "Health checks"], correct: [1], explanation: "Protect the core journeys; shed nice-to-haves early with fast 503s." },
            { type: "single", prompt: "A downstream call should wait at most…", options: ["30 seconds, always", "Until the request's remaining deadline (propagated from the caller), based on the dependency's p99", "Forever, to be safe", "1 ms"], correct: [1], explanation: "Deadline propagation stops work nobody is waiting for." },
            { type: "single", prompt: "Which DR pattern gives near-zero RTO for region loss?", options: ["Backup & restore", "Pilot light", "Warm standby", "Active-active"], correct: [3], explanation: "Both regions already serve traffic; you just route away." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 8
    {
      title: "Data at Scale",
      description: "Stampedes, hot keys and invalidation at scale; isolation levels, anomalies, locking, double booking, B-tree vs LSM.",
      items: [
        { kind: "article", title: "Caching at scale", summary: "Stampedes, hot keys, consistency, cache failure and CDN invalidation.", minutes: 8, blocks: article("15-caching-at-scale.md") },
        { kind: "article", title: "Isolation, locking and double booking", summary: "Anomalies, isolation levels, optimistic vs pessimistic, and seat holds.", minutes: 10, blocks: article("16-isolation-locking.md") },
        { kind: "lab", title: "Lab: Ticket booking without double booking", summary: "Expiring holds, payment that confirms only valid holds, idempotent retries.", lab: "sd2-seat-booking", minutes: 30 },
        practiceDataAtScale,
        {
          kind: "quiz", title: "Quiz: Data at scale", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What's PostgreSQL's default isolation level?", options: ["Read uncommitted", "Read committed", "Repeatable read", "Serializable"], correct: [1], explanation: "MySQL InnoDB defaults to repeatable read." },
            { type: "single", prompt: "Which anomaly does only **serializable** isolation (or explicit locking) prevent?", options: ["Dirty read", "Non-repeatable read", "Write skew", "None"], correct: [2], explanation: "Two transactions check the same condition and write different rows." },
            { type: "single", prompt: "Safest way to decrement stock without overselling at high concurrency?", options: ["SELECT stock, then UPDATE stock = value - 1", "UPDATE … SET stock = stock - 1 WHERE id = ? AND stock > 0 (check rows affected)", "Cache stock in Redis and write back later", "Use a bigger server"], correct: [1], explanation: "One atomic statement: no read-then-write race." },
            { type: "single", prompt: "The read–delete race in cache-aside can leave a stale value. A known fix is…", options: ["No TTLs", "Leases/tokens issued on miss (only the token holder may fill), plus short TTLs", "Bigger caches", "Write-back caching"], correct: [1], explanation: "From Facebook's memcache design." },
            { type: "single", prompt: "LSM-tree storage engines are optimised for…", options: ["Complex joins", "High write throughput (sequential appends, compaction later)", "Small datasets", "In-place updates"], correct: [1], explanation: "B-trees favour reads and range scans; LSMs favour writes." },
            { type: "single", prompt: "Why put a unique constraint on (show_id, seat_id) even with careful hold logic?", options: ["It's faster", "As a last line of defence: the database itself refuses a double booking", "Postgres requires it", "To save storage"], correct: [1], explanation: "Defence in depth for the invariant that matters most." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 9
    {
      title: "Geo, Search and Probabilistic Structures",
      description: "Geohash/H3/S2, live locations, search pipelines and alias swaps, Bloom filters, HyperLogLog and count-min sketches.",
      items: [
        { kind: "article", title: "Geo-indexing and search pipelines", summary: "Cells and neighbours, live positions at 40k/s, CDC-fed search, typeahead at scale.", minutes: 9, blocks: article("17-geo-and-search.md") },
        { kind: "article", title: "Bloom filters, HyperLogLog and sketches", summary: "Answers that are almost right, in tiny memory.", minutes: 7, blocks: article("18-probabilistic.md") },
        { kind: "lab", title: "Lab: Nearby riders and a Bloom filter", summary: "Grid-cell indexing, 9-cell search with real distances, and a Bloom filter.", lab: "sd2-geo-and-bloom", minutes: 35 },
        practiceGeoProbabilistic,
        {
          kind: "quiz", title: "Quiz: Geo and probabilistic structures", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Why search a cell's 8 neighbours as well as the cell itself?", options: ["For load balancing", "Points near a cell edge have close neighbours across the border", "Geohash requires it", "To find more restaurants"], correct: [1], explanation: "Then filter by real distance." },
            { type: "single", prompt: "Which property do Bloom filters guarantee?", options: ["No false positives", "No false negatives", "Exact counts", "Deletion support"], correct: [1], explanation: "\"No\" is definite; \"maybe\" may be wrong." },
            { type: "single", prompt: "Count unique daily visitors per page for 1M pages, cheaply. Use…", options: ["A Bloom filter", "HyperLogLog (~12 KB each, ~1% error)", "A list of all visitor ids", "A count-min sketch"], correct: [1], explanation: "HLL estimates cardinality and merges across time ranges." },
            { type: "single", prompt: "How do you reindex Elasticsearch with zero downtime?", options: ["Delete the index and rebuild it", "Build a new index, then atomically switch an alias to it", "Stop all writes for an hour", "Use a bigger cluster"], correct: [1], explanation: "Readers always query the alias." },
            { type: "single", prompt: "Where should 40,000 GPS updates per second of **latest rider positions** go?", options: ["A Postgres UPDATE per ping", "An in-memory geo store (Redis) with TTLs; the history stream to Kafka", "The search index", "Object storage"], correct: [1], explanation: "Ephemeral, high-rate data belongs in memory." },
            { type: "single", prompt: "Why do LSM-tree databases use Bloom filters?", options: ["To compress data", "To skip reading files that can't contain the requested key", "To encrypt keys", "To order writes"], correct: [1], explanation: "That cuts read amplification." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 10
    {
      title: "Security at Scale",
      description: "OAuth 2.0 and OIDC flows, token lifetimes and rotation, zero trust and mTLS, secrets and KMS, webhooks, multi-tenancy.",
      items: [
        { kind: "article", title: "OAuth, OIDC, tokens and zero trust", summary: "Flows, rotation with reuse detection, mTLS, secrets, signed webhooks.", minutes: 10, blocks: article("19-security-at-scale.md") },
        { kind: "lab", title: "Lab: Verify webhooks and rotate refresh tokens", summary: "HMAC + timestamp + dedupe, then rotation that catches stolen tokens.", lab: "sd2-webhook-signatures", minutes: 30 },
        practiceSecurityScale,
        {
          kind: "quiz", title: "Quiz: Security at scale", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "OAuth 2.0 is primarily about…", options: ["Authentication", "Delegated authorization: letting an app access an API on a user's behalf", "Encrypting databases", "Password hashing"], correct: [1], explanation: "OIDC adds authentication (the ID token) on top." },
            { type: "single", prompt: "What does PKCE protect against?", options: ["SQL injection", "An intercepted authorization code being exchanged by a different app", "DDoS", "Expired certificates"], correct: [1], explanation: "Only the app holding the code_verifier can redeem the code." },
            { type: "single", prompt: "Why include a timestamp in webhook signatures and reject old ones?", options: ["For logging", "To stop replays of old, genuine webhooks", "To make signatures shorter", "For time zones"], correct: [1], explanation: "A captured webhook stays validly signed forever otherwise." },
            { type: "single", prompt: "What does mTLS add between services?", options: ["Faster connections", "Both sides prove their identity with certificates, so every call is authenticated", "Compression", "Caching"], correct: [1], explanation: "That's the basis of zero trust inside the network." },
            { type: "single", prompt: "Envelope encryption means…", options: ["Encrypting emails", "Data is encrypted with a data key, and the data key is encrypted by a master key in a KMS", "Two passwords", "Encrypting only the headers"], correct: [1], explanation: "The master key never leaves the KMS/HSM; rotation and audit happen there." },
            { type: "single", prompt: "A used refresh token is presented again. Rotation policy says…", options: ["Accept it", "Revoke the entire token family and force re-login", "Extend it", "Ignore it"], correct: [1], explanation: "Reuse means a stolen copy exists." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 11
    {
      title: "Operating at Scale",
      description: "User-centric SLIs and SLOs, multi-window burn-rate alerts, tracing, automated canary analysis, safe migrations, incidents.",
      items: [
        { kind: "article", title: "SLOs, burn rates and progressive delivery", summary: "Alerting that respects the error budget, and canaries that judge themselves.", minutes: 10, blocks: article("20-operating-at-scale.md") },
        { kind: "lab", title: "Lab: SLO burn-rate alerts and canary analysis", summary: "Sliding-window burn rates, the page/ticket policy, and canary verdicts.", lab: "sd2-burn-rate", minutes: 30 },
        practiceOperations,
        {
          kind: "quiz", title: "Quiz: Operating at scale", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "code_output", prompt: "SLO 99.9%. In the last hour 1.5% of requests failed. What's the burn rate?", code: "error_rate = 0.015\nbudget_rate = 1 - 0.999\nprint(round(error_rate / budget_rate, 1))", codeLanguage: "python", accepted: ["15.0", "15"], explanation: "1.5% ÷ 0.1% = 15: fast enough to page if the 5-minute window agrees." },
            { type: "single", prompt: "Why pair a long window with a short window in burn-rate alerts?", options: ["To double the alerts", "The long window shows it's significant; the short window shows it's still happening, so alerts resolve quickly", "To save money", "It's required by Prometheus"], correct: [1], explanation: "That avoids both noisy and stale alerts." },
            { type: "single", prompt: "A canary should be compared with…", options: ["Yesterday's metrics", "A baseline running the old version at the same time", "The SLO only", "Nothing"], correct: [1], explanation: "Same time, same traffic mix: a fair comparison." },
            { type: "single", prompt: "Good SLIs measure…", options: ["CPU and memory", "What users experience: good events ÷ valid events (e.g. orders succeeding under 1 s)", "Number of deploys", "Lines of code"], correct: [1], explanation: "Measure close to the user." },
            { type: "single", prompt: "To keep traces connected through Kafka, you must…", options: ["Use synchronous calls only", "Propagate trace context in message headers", "Disable sampling", "Use one partition"], correct: [1], explanation: "Async hops break traces unless context travels with the message." },
            { type: "single", prompt: "During an incident, the first priority is to…", options: ["Find the root cause", "Mitigate (roll back, fail over, shed load) and communicate", "Write the postmortem", "Assign blame"], correct: [1], explanation: "Restore service first; root cause and postmortem follow." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 12
    {
      title: "Interview Mastery and Capstone",
      description: "The senior playbook, one food-delivery order traced end to end, 15 classic questions, the capstone lab and a mock exam.",
      items: [
        { kind: "article", title: "The senior interview playbook", summary: "Driving the 45 minutes, choosing deep dives, and talking trade-offs.", minutes: 8, blocks: article("21-senior-playbook.md") },
        { kind: "article", title: "Case study: one food-delivery order", summary: "Order #HYD-48213 through twelve decisions and twelve failure drills.", minutes: 12, blocks: article("22-case-study.md") },
        { kind: "article", title: "Fifteen classic questions", summary: "The hard part of each, with outlines for practice.", minutes: 12, blocks: article("23-classic-questions.md") },
        { kind: "lab", title: "Capstone lab: The food-delivery order core", summary: "Idempotent orders, restaurant timers with refunds, nearest-rider dispatch.", lab: "sd2-capstone-dispatch", minutes: 45 },
        practiceSeniorInterview,
        {
          kind: "quiz", title: "Mock exam: Intermediate to senior", summary: "20 questions across the whole course.", minutes: 20, passScore: 70, showAnswers: true, shuffle: true,
          questions: [
            { type: "single", prompt: "Wallet balance during a network partition should be…", options: ["AP", "CP", "Cached", "Eventually consistent"], correct: [1], explanation: "Money must never be wrong; refuse instead." },
            { type: "single", prompt: "Two dependencies in series at 99.9% and 99.95%. Path availability is…", options: ["Higher than 99.95%", "About 99.85%", "Exactly 99.9%", "About 99.99%"], correct: [1], explanation: "0.999 × 0.9995 ≈ 0.9985." },
            { type: "single", prompt: "Consistent hashing with virtual nodes mainly gives you…", options: ["Strong consistency", "Minimal key movement on membership changes and even load", "Faster disks", "Encryption"], correct: [1], explanation: "~1/N keys move; vnodes balance the arcs." },
            { type: "single", prompt: "N=5 replicas. Which W/R is strongly consistent and tolerates 2 failures for both reads and writes?", options: ["W=1, R=1", "W=3, R=3", "W=5, R=1", "W=2, R=2"], correct: [1], explanation: "3 + 3 > 5, and 3 of 5 survive 2 failures." },
            { type: "single", prompt: "A paused ex-leader's late writes are blocked by…", options: ["Retries", "Fencing tokens checked by storage", "Bigger timeouts", "Read repair"], correct: [1], explanation: "Storage rejects tokens older than the newest it has seen." },
            { type: "single", prompt: "The customer was charged but the restaurant rejected the order. The saga should…", options: ["Do nothing", "Run the refund, then cancel the order (newest first)", "Retry the charge", "Use 2PC next time"], correct: [1], explanation: "Compensate completed steps in reverse order." },
            { type: "single", prompt: "Kafka consumers in one group exceed the partition count. The extra consumers…", options: ["Share partitions", "Sit idle", "Create new partitions", "Crash"], correct: [1], explanation: "One consumer per partition per group." },
            { type: "single", prompt: "The celebrity problem in feeds is solved by…", options: ["Fan-out on write for everyone", "A hybrid: push normal accounts, pull celebrities at read time", "Removing celebrities", "A bigger database"], correct: [1], explanation: "Bounded writes, slightly heavier reads." },
            { type: "single", prompt: "A slow recommendations service exhausts checkout's threads. Pattern?", options: ["Bulkhead (separate pools) + timeouts + fallback", "Retries", "Sharding", "Sticky sessions"], correct: [0], explanation: "Isolate resources per dependency." },
            { type: "single", prompt: "Three layers each retry twice (3 attempts). Worst-case calls to the bottom service per user request?", options: ["6", "9", "27", "81"], correct: [2], explanation: "3³ = 27." },
            { type: "single", prompt: "Read committed isolation fails to prevent…", options: ["Dirty reads", "Lost updates from read-modify-write races", "Committed reads", "Durability"], correct: [1], explanation: "Use atomic updates, locks or version checks." },
            { type: "single", prompt: "Seat holds should be acquired with…", options: ["A SELECT then an UPDATE", "One conditional UPDATE that only succeeds if the seat is free or the hold has expired", "A cron job", "Client-side checks"], correct: [1], explanation: "Atomic claim, no race." },
            { type: "single", prompt: "Nearby search: search the cell plus neighbours, then…", options: ["Return everything found", "Filter by real distance", "Sort by rider id", "Pick a random rider"], correct: [1], explanation: "Cells are coarse; distance is precise." },
            { type: "single", prompt: "Unique visitors per day across 1M pages, cheaply:", options: ["HyperLogLog", "Bloom filter", "Exact sets", "Count-min sketch"], correct: [0], explanation: "~12 KB per counter, about 1% error, and mergeable." },
            { type: "single", prompt: "The OAuth flow for a mobile app's user sign-in:", options: ["Implicit", "Password grant", "Authorization code + PKCE", "Client credentials"], correct: [2], explanation: "Public clients use code + PKCE." },
            { type: "single", prompt: "A webhook with a valid signature but a timestamp 2 hours old should be…", options: ["Accepted", "Rejected as a possible replay", "Re-signed", "Queued forever"], correct: [1], explanation: "Timestamp tolerance stops replays." },
            { type: "single", prompt: "Page when burn rate is above 14.4 over…", options: ["Only 5 minutes", "1 hour AND 5 minutes", "30 days", "1 minute"], correct: [1], explanation: "Significant and ongoing." },
            { type: "single", prompt: "The canary has 0.9% errors vs a 0.2% baseline (rule: > 2× + 0.1 pp). Verdict?", options: ["Promote", "Roll back", "Wait", "Lower the threshold"], correct: [1], explanation: "0.9% > 0.5%." },
            { type: "single", prompt: "The safe order for renaming a column on a busy table:", options: ["Rename, then deploy", "Expand → backfill → switch reads → contract", "Drop, then add", "Deploy, then rename"], correct: [1], explanation: "Old and new code work at every step." },
            { type: "single", prompt: "In a senior interview, the best deep dive for \"design a ticket booking system\" is…", options: ["The poster CDN", "Seat holds, double-booking prevention and flash-sale admission", "Email templates", "Login"], correct: [1], explanation: "Go where naive designs fail." },
          ],
        },
      ],
    },
  ],
};
