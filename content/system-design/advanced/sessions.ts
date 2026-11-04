// System Design: Intermediate to Senior: interactive "learn by doing" sessions, one per section.
// Hands-on scenes use the sd-* animations (goal mode) plus scenario-picker and match-zones.
// Outcome keys in `feedback` match what each animation reports (see its interactive.json).
// Deploy to an existing database: npm run seed -- --sync-sessions

import type { SeedItem } from "../../courses";

type SessionItem = Extract<SeedItem, { kind: "session" }>;

const SETTINGS = { allowSkip: false, completion: "required_scenes" as const, celebrate: true };
const fb = (tone: "correct" | "incorrect" | "neutral", md: string, hint?: string) => ({ tone, md, ...(hint ? { hint } : {}) });
const pickFeedback = (wrong: string) => ({
  correct: fb("correct", "Right call for these requirements."),
  "chose:a": fb("incorrect", wrong),
  "chose:b": fb("incorrect", wrong),
  "chose:c": fb("incorrect", wrong),
  "chose:d": fb("incorrect", wrong),
});

// ─────────────────────────────────────────────────────────────── 1. Trade-offs
export const practiceTradeoffs: SessionItem = {
  kind: "session",
  title: "Practice: CP or AP, and how many nines?",
  summary: "Choose a consistency model per feature, then reason about availability and error budgets.",
  minutes: 10,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "cp-or-ap",
      type: "interactive",
      title: "CP or AP?",
      prompt_md: "During a network partition, what should each feature do?",
      interactive_id: "scenario-picker",
      concept: "CAP",
      props: {
        eyebrow: "During a partition…",
        options: [
          { id: "cp", label: "CP: refuse if unsure", desc: "consistent, sometimes unavailable" },
          { id: "ap", label: "AP: always answer", desc: "available, sometimes stale" },
        ],
        rounds: [
          { scenario: "Debiting a customer's **wallet balance**.", answer: "cp", why: "Answering from a stale balance allows double spending. Refuse instead." },
          { scenario: "Showing a restaurant's **star rating** on its menu page.", answer: "ap", why: "A rating a few minutes old is harmless; an error page isn't." },
          { scenario: "Reserving the **last unit of stock** in a flash sale.", answer: "cp", why: "Two sides of a partition could both sell the last unit. Inventory needs consistency." },
          { scenario: "The **ETA** shown on the tracking screen.", answer: "ap", why: "An approximate ETA beats no ETA. It corrects itself when the partition heals." },
          { scenario: "Adding an item to a **shopping cart** (merged later if needed).", answer: "ap", why: "Carts are the classic AP example (Dynamo): accept the write, merge conflicting versions later." },
        ],
      },
      hints: ["Ask: what's worse here, a wrong answer or no answer?"],
      takeaway_md: "**Money and inventory → CP.** Display data like ratings, ETAs and carts → AP with eventual consistency. Real systems choose per feature, not per company.",
      feedback: {
        correct: fb("correct", "Right trade-off."),
        "chose:cp": fb("incorrect", "Refusing here costs availability for data where a slightly stale answer is fine."),
        "chose:ap": fb("incorrect", "Answering from a possibly stale copy here can lose money or oversell. Some data must be correct or nothing."),
      },
    },
    {
      id: "nines",
      type: "interactive",
      title: "Availability arithmetic",
      prompt_md: "Pick the closest answer.",
      interactive_id: "scenario-picker",
      concept: "Availability maths",
      props: {
        eyebrow: "Closest answer",
        rounds: [
          {
            scenario: "A request calls **5 services in series**, each 99.9% available. Path availability?",
            options: [{ id: "a", label: "99.9%" }, { id: "b", label: "~99.5%" }, { id: "c", label: "~99.99%" }, { id: "d", label: "~95%" }],
            answer: "b",
            why: "0.999⁵ ≈ 0.995: the chain is worse than any single link.",
          },
          {
            scenario: "**Two independent replicas**, each 99% available, where either can serve. Tier availability?",
            options: [{ id: "a", label: "98%" }, { id: "b", label: "99%" }, { id: "c", label: "99.5%" }, { id: "d", label: "99.99%" }],
            answer: "d",
            why: "Down only if both are down: 1 − 0.01² = 0.9999.",
          },
          {
            scenario: "SLO **99.95%** over **30 days**. Error budget?",
            options: [{ id: "a", label: "~4 min" }, { id: "b", label: "~22 min" }, { id: "c", label: "~43 min" }, { id: "d", label: "~3.6 h" }],
            answer: "b",
            why: "0.0005 × 43,200 minutes ≈ 21.6 minutes.",
          },
        ],
      },
      hints: ["Series: multiply availabilities. Parallel: multiply the unavailabilities, then subtract from 1."],
      takeaway_md: "Series multiplies availabilities (every hop costs nines); parallel multiplies failure probabilities (redundancy adds nines). Budget = (1 − SLO) × window.",
      feedback: pickFeedback("Recompute: series multiplies availabilities, parallel multiplies failure chances, and the budget is (1 − SLO) × minutes in the window."),
    },
    {
      id: "check-budget",
      type: "check",
      title: "Quick check",
      concept: "Error budgets",
      question: {
        type: "single",
        prompt: "It's day 12 of 30 and the service has already spent **110%** of its monthly error budget. What does an error-budget policy say to do?",
        options: [
          { id: "a", text: "Nothing; budgets are just reporting" },
          { id: "b", text: "Freeze risky launches and spend the time on reliability until the budget recovers" },
          { id: "c", text: "Lower the SLO so the budget isn't exceeded" },
          { id: "d", text: "Deploy more often to fix it faster" },
        ],
        correct: ["b"],
        explanation: "The budget is the agreed trade-off between speed and reliability. When it's spent, reliability work takes priority.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. That's what makes the SLO more than a number."),
        "opt:a": fb("incorrect", "Then the SLO has no teeth. The budget exists to drive decisions."),
        "opt:c": fb("incorrect", "Moving the goalposts hides the problem from users who still feel it."),
        "opt:d": fb("incorrect", "More risky changes while unreliable usually burns more budget."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 2. Partitioning
export const practicePartitioning: SessionItem = {
  kind: "session",
  title: "Practice: grow a cluster, choose a shard key",
  summary: "Add a node without a cache-miss storm, then choose shard keys and hot-key fixes.",
  minutes: 12,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "grow-cluster",
      type: "interactive",
      title: "4 → 5 nodes, gently",
      prompt_md: "Choose a scheme (and virtual nodes), then press **Add a node** once. It counts.",
      interactive_id: "sd-hash-ring",
      props: { goal: true },
      concept: "Consistent hashing",
      hints: [
        "With hash % N, changing N moves most keys.",
        "One point per node gives very uneven arcs. Try 100–200 virtual nodes.",
      ],
      takeaway_md: "Consistent hashing moves only ~**1/N** of keys when a node joins; **100–200 virtual nodes** per server keep the load even.",
      feedback: {
        correct: fb("correct", "About a fifth of the keys moved (the new node's fair share), and the load is even."),
        "modulo-reshuffle": fb("incorrect", "Most keys changed nodes: a cache-miss storm.", "Switch to consistent hashing, press Reset to 4 nodes, then add the node again."),
        unbalanced: fb("incorrect", "Few keys moved, but the load is very uneven. One node owns far more than the others.", "Add virtual nodes, reset, and add the node again."),
      },
    },
    {
      id: "shard-key",
      type: "interactive",
      title: "Pick the shard key",
      prompt_md: "Choose the best shard key for each system.",
      interactive_id: "scenario-picker",
      concept: "Shard keys",
      props: {
        eyebrow: "Best shard key",
        rounds: [
          {
            scenario: "Chat app: messages are always read as \"the latest 50 in this conversation\".",
            options: [{ id: "a", label: "message_id" }, { id: "b", label: "conversation_id" }, { id: "c", label: "sender_id" }, { id: "d", label: "created_at" }],
            answer: "b",
            why: "Every hot query is per conversation, so it touches one shard.",
          },
          {
            scenario: "B2B SaaS: every query is scoped to one company; companies differ in size by 1,000×.",
            options: [{ id: "a", label: "tenant_id (biggest tenants on dedicated shards)" }, { id: "b", label: "user_id" }, { id: "c", label: "created_at" }, { id: "d", label: "country" }],
            answer: "a",
            why: "Tenant-scoped queries stay on one shard; directory placement gives giant tenants their own.",
          },
          {
            scenario: "IoT: 2M devices send readings every 10 s; queries ask for one device's last 24 h.",
            options: [{ id: "a", label: "timestamp" }, { id: "b", label: "reading_id" }, { id: "c", label: "device_id (with time-ordered rows inside)" }, { id: "d", label: "sensor_type" }],
            answer: "c",
            why: "Sharding by time alone puts all new writes on one shard. device_id spreads writes and serves per-device queries.",
          },
        ],
      },
      hints: ["Which key appears in the hottest query, has many values, and spreads writes evenly?"],
      takeaway_md: "A good shard key is in **most queries**, has **high cardinality**, and spreads **writes** evenly. Never shard by time alone.",
      feedback: pickFeedback("Check the three tests: is it in the hot query, does it have many values, and does it spread new writes?"),
    },
    {
      id: "check-hot-counter",
      type: "check",
      title: "Quick check",
      concept: "Hot keys",
      question: {
        type: "single",
        prompt: "A live-stream's **like counter** gets 80,000 increments/s on one key, saturating its shard. Best fix?",
        options: [
          { id: "a", text: "Add more shards" },
          { id: "b", text: "Salt the key: write to counter:42#0…#15 at random, and sum the 16 on read" },
          { id: "c", text: "Use a bigger TTL" },
          { id: "d", text: "Move the counter to the primary database" },
        ],
        correct: ["b"],
        explanation: "Extra shards don't help one key; splitting the key spreads its writes, and reads sum a handful of values.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Split one hot key into many, then aggregate on read."),
        "opt:a": fb("incorrect", "A single key still lives on a single shard, however many shards you add."),
        "opt:c": fb("incorrect", "TTL is about expiry, not write volume."),
        "opt:d": fb("incorrect", "That moves the hot spot to a more expensive place."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 3. Replication and consensus
export const practiceConsensus: SessionItem = {
  kind: "session",
  title: "Practice: quorums, clusters and clocks",
  summary: "Pick W and R that are consistent and survive a failure, size a consensus cluster, and read vector clocks.",
  minutes: 12,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "pick-quorum",
      type: "interactive",
      title: "W and R for N = 3",
      prompt_md: "Set W and R, try writes and reads with a replica down, then press **Check my W and R**.",
      interactive_id: "sd-quorum",
      props: { goal: true },
      concept: "Quorums",
      hints: ["For overlap you need R + W > N.", "To survive one replica down, neither W nor R can be 3."],
      takeaway_md: "**R + W > N** gives overlap (fresh reads); **W, R ≤ N − f** keeps you available with f failures. For N = 3: **W = 2, R = 2**.",
      feedback: {
        correct: fb("correct", "W = 2, R = 2: always overlapping, and one replica can be down."),
        "stale-possible": fb("incorrect", "R + W isn't more than 3, so a read can miss the latest write. Try it with the buttons."),
        "not-available": fb("incorrect", "With one replica down you can't reach a quorum of 3, so reads or writes fail."),
      },
    },
    {
      id: "cluster-size",
      type: "interactive",
      title: "Consensus cluster sizing",
      prompt_md: "Choose the right answer about Raft clusters.",
      interactive_id: "scenario-picker",
      concept: "Raft",
      props: {
        eyebrow: "Raft",
        rounds: [
          {
            scenario: "You need to survive **2** simultaneous node failures. Smallest cluster?",
            options: [{ id: "a", label: "3 nodes" }, { id: "b", label: "4 nodes" }, { id: "c", label: "5 nodes" }, { id: "d", label: "6 nodes" }],
            answer: "c",
            why: "A majority of 5 is 3, so 2 can fail. 4 nodes need 3 for a majority and still tolerate only 1.",
          },
          {
            scenario: "A 3-node etcd cluster is split 2 | 1 by a partition. What happens?",
            options: [{ id: "a", label: "Both sides elect leaders and accept writes" }, { id: "b", label: "The side with 2 nodes keeps working; the single node can't commit writes" }, { id: "c", label: "The whole cluster stops" }, { id: "d", label: "The single node becomes leader because it's alone" }],
            answer: "b",
            why: "Only the side with a majority can elect a leader and commit. That's what prevents split brain.",
          },
          {
            scenario: "An old leader wakes from a 40-second GC pause and tries to write with lock token 33. Storage has already seen token 34. What should happen?",
            options: [{ id: "a", label: "Accept: it was the leader" }, { id: "b", label: "Reject: a newer token was seen (fencing)" }, { id: "c", label: "Accept, then reconcile later" }, { id: "d", label: "Restart the storage" }],
            answer: "b",
            why: "Fencing tokens let storage reject writes from stale lock holders. Nothing else can stop a paused process.",
          },
        ],
      },
      hints: ["Majority = ⌊N/2⌋ + 1."],
      takeaway_md: "Use odd cluster sizes (3 tolerates 1 failure, 5 tolerates 2). Only a majority can commit, and fencing tokens stop zombie leaders.",
      feedback: pickFeedback("Think majorities: who can still form ⌊N/2⌋ + 1, and which writes would the storage accept?"),
    },
    {
      id: "check-vector",
      type: "check",
      title: "Quick check",
      concept: "Vector clocks",
      question: {
        type: "single",
        prompt: "Two versions of a cart have vector clocks **{phone: 3, web: 1}** and **{phone: 2, web: 2}**. What's their relationship?",
        options: [
          { id: "a", text: "The first happened before the second" },
          { id: "b", text: "The second happened before the first" },
          { id: "c", text: "Concurrent: a conflict that needs merging" },
          { id: "d", text: "Equal" },
        ],
        correct: ["c"],
        explanation: "phone is higher in the first, web is higher in the second, so neither saw the other's write.",
      },
      feedback: {
        "opt:c": fb("correct", "Yes. Merge them (union the cart items), or ask the user."),
        "opt:a": fb("incorrect", "For \"before\", every counter must be ≤. Compare web: 1 vs 2, and phone: 3 vs 2."),
        "opt:b": fb("incorrect", "For \"before\", every counter must be ≤. Compare phone: 2 vs 3."),
        "opt:d": fb("incorrect", "The counters differ."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 4. Transactions across services
export const practiceTransactions: SessionItem = {
  kind: "session",
  title: "Practice: keep the money right",
  summary: "Pair each saga step with its compensation, then pick the right tool for four consistency problems.",
  minutes: 10,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "compensations",
      type: "interactive",
      title: "Every step needs an undo",
      prompt_md: "Drag each compensation onto the step it undoes.",
      interactive_id: "match-zones",
      concept: "Sagas",
      props: {
        eyebrow: "Step → compensation",
        zones: [
          { id: "order", label: "Create order (PENDING)" },
          { id: "charge", label: "Charge ₹349 via UPI" },
          { id: "stock", label: "Reserve the last 2 units of mango kulfi" },
          { id: "loyalty", label: "Award 35 loyalty points" },
        ],
        items: [
          { id: "charge", label: "Refund ₹349 (a new transaction)", zone: "charge" },
          { id: "loyalty", label: "Deduct the 35 points", zone: "loyalty" },
          { id: "order", label: "Mark the order CANCELLED", zone: "order" },
          { id: "stock", label: "Release the 2 units", zone: "stock" },
          { id: "decoy", label: "ROLLBACK the payment provider's database", zone: null },
        ],
      },
      hints: ["Compensations are new business actions. You can't roll back someone else's database."],
      takeaway_md: "Compensations **semantically undo** completed steps with new, idempotent actions, run newest-first. You can't roll back another company's system.",
      feedback: {
        correct: fb("correct", "All paired, and the impossible rollback left out."),
        incomplete: fb("neutral", "Right so far. Place the rest (one card fits nowhere)."),
        "wrong:decoy": fb("incorrect", "You can't roll back another system's committed transaction. You issue a refund."),
        "wrong:charge": fb("incorrect", "A charge is undone with a refund."),
        "wrong:order": fb("incorrect", "The order is undone by cancelling it."),
        "wrong:stock": fb("incorrect", "A reservation is undone by releasing it."),
        "wrong:loyalty": fb("incorrect", "Points awarded are undone by deducting them."),
      },
    },
    {
      id: "which-tool",
      type: "interactive",
      title: "Which tool fixes it?",
      prompt_md: "Pick the standard fix for each problem.",
      interactive_id: "scenario-picker",
      concept: "Distributed consistency",
      props: {
        eyebrow: "Standard fix",
        options: [
          { id: "saga", label: "Saga", desc: "local steps + compensations" },
          { id: "outbox", label: "Transactional outbox", desc: "event in the same DB transaction" },
          { id: "idem", label: "Idempotent consumer", desc: "dedupe by message id" },
          { id: "fence", label: "Fencing token", desc: "storage rejects stale holders" },
        ],
        rounds: [
          { scenario: "The order row was committed, but the service crashed before publishing `OrderPlaced`, so nobody else heard about it.", answer: "outbox", why: "Write the event in the same transaction, and a relay publishes it." },
          { scenario: "Payment succeeded in one service, but the restaurant service rejected the order. The customer is charged for nothing.", answer: "saga", why: "A saga runs the compensation: refund, then cancel." },
          { scenario: "Kafka redelivered `OrderPlaced` after a consumer restart, and the loyalty service awarded points twice.", answer: "idem", why: "Record processed message ids in the same transaction as the effect." },
          { scenario: "A cron job holding a Redis lock paused for 45 s; the lock expired, a second instance ran, then the first woke up and wrote too.", answer: "fence", why: "An increasing token checked by the storage rejects the stale writer." },
        ],
      },
      hints: ["Ask: is the problem a half-finished multi-service flow, a lost event, a duplicate event, or a stale lock holder?"],
      takeaway_md: "**Saga** for multi-service flows, **outbox** for state + event atomicity, **idempotent consumers** for redelivery, **fencing** for stale lock holders.",
      feedback: {
        correct: fb("correct", "Textbook fix."),
        "chose:saga": fb("incorrect", "Sagas coordinate multi-step business flows. Is that the failure here?"),
        "chose:outbox": fb("incorrect", "The outbox keeps a DB change and its event atomic. Is that the failure here?"),
        "chose:idem": fb("incorrect", "Idempotent consumers make duplicates harmless. Is a duplicate the issue here?"),
        "chose:fence": fb("incorrect", "Fencing stops stale lock holders. Is a lock involved here?"),
      },
    },
    {
      id: "check-2pc",
      type: "check",
      title: "Quick check",
      concept: "2PC",
      question: {
        type: "single",
        prompt: "Why is two-phase commit rarely used **between microservices**?",
        options: [
          { id: "a", text: "It isn't atomic" },
          { id: "b", text: "It blocks: if the coordinator fails after PREPARE, participants hold locks and wait, and every service must support it" },
          { id: "c", text: "It only works with NoSQL databases" },
          { id: "d", text: "It's too new" },
        ],
        correct: ["b"],
        explanation: "2PC couples the availability of every participant and can block on coordinator failure. Sagas trade isolation for availability.",
      },
      feedback: {
        "opt:b": fb("correct", "Right. Blocking and tight coupling."),
        "opt:a": fb("incorrect", "2PC is atomic. That's its strength; the cost is blocking and coupling."),
        "opt:c": fb("incorrect", "It's mostly used by relational and distributed SQL databases."),
        "opt:d": fb("incorrect", "It's decades old."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 5. Streams
export const practiceStreams: SessionItem = {
  kind: "session",
  title: "Practice: partitions, consumers and fan-out",
  summary: "Size a Kafka topic for dinner peak, then choose fan-out strategies.",
  minutes: 12,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "size-topic",
      type: "interactive",
      title: "600 events per second",
      prompt_md: "Set partitions and consumers, then **Check my setup**.",
      interactive_id: "sd-partitions",
      props: { goal: { rate: 600, perConsumer: 100 }, partitions: 2, consumers: 4 },
      concept: "Partitions and consumer groups",
      hints: ["Each consumer can only take 100/s, so you need at least 6 busy consumers.", "A partition is read by one consumer per group, so you need at least as many partitions as consumers."],
      takeaway_md: "**Parallelism = number of partitions.** Size partitions for peak throughput ÷ per-consumer throughput (plus growth). Extra consumers beyond that sit idle.",
      feedback: {
        correct: fb("correct", "Every consumer is busy and none is overloaded. Per-order ordering holds because events are keyed by order id."),
        "idle-consumers": fb("incorrect", "Some consumers have no partition to read.", "Partitions ≥ consumers."),
        lagging: fb("incorrect", "At least one consumer gets more than 100 events/s, so lag will grow.", "You need ≥ 6 consumers and ≥ 6 partitions, and each consumer should get an equal share."),
      },
    },
    {
      id: "fanout",
      type: "interactive",
      title: "Push, pull or hybrid?",
      prompt_md: "Pick the fan-out strategy.",
      interactive_id: "scenario-picker",
      concept: "Fan-out",
      props: {
        eyebrow: "Strategy",
        options: [
          { id: "push", label: "Fan-out on write", desc: "copy to inboxes at post time" },
          { id: "pull", label: "Fan-out on read", desc: "gather at read time" },
          { id: "hybrid", label: "Hybrid", desc: "push normal, pull celebrities" },
        ],
        rounds: [
          { scenario: "A social app where most users have ~200 followers, a few have 30M, and feeds are read 100× more than posts are written.", answer: "hybrid", why: "Push for the many, pull for the few giants, so you never do 30M writes per post." },
          { scenario: "An internal team tool: 2,000 users, each following ~10 projects; feeds are opened a few times a day.", answer: "pull", why: "At this scale, gathering at read time is simple and fast enough. No inbox infrastructure needed." },
          { scenario: "A messaging app where groups have at most 256 members and messages must appear instantly.", answer: "push", why: "Bounded fan-out (≤ 256) and instant delivery: push to each member." },
        ],
      },
      hints: ["What's the biggest follower count, and how read-heavy is it?"],
      takeaway_md: "Push when fan-out is bounded and reads dominate; pull when it's small or rarely read; **hybrid** when a few accounts have enormous followings.",
      feedback: {
        correct: fb("correct", "Right strategy for that shape of data."),
        "chose:push": fb("incorrect", "Pushing means one write per follower. Check the biggest follower count, and whether pushing is needed at all."),
        "chose:pull": fb("incorrect", "Pulling makes every read gather from many sources. Check how often feeds are read."),
        "chose:hybrid": fb("incorrect", "The hybrid adds complexity. Is there a celebrity problem here?"),
      },
    },
    {
      id: "check-offsets",
      type: "check",
      title: "Quick check",
      concept: "Offsets",
      question: {
        type: "single",
        prompt: "A consumer should commit its offset…",
        options: [
          { id: "a", text: "Before processing, so the event is never processed twice" },
          { id: "b", text: "After processing (idempotently), accepting that a crash may cause a reprocess" },
          { id: "c", text: "Never; Kafka tracks it automatically per message" },
          { id: "d", text: "Only once a day" },
        ],
        correct: ["b"],
        explanation: "Commit-before-process loses events on a crash; commit-after-process with idempotent handling gives effectively-once results.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. At-least-once delivery plus idempotency."),
        "opt:a": fb("incorrect", "If it crashes after committing but before processing, that event is lost."),
        "opt:c": fb("incorrect", "Consumers commit offsets per partition (automatically or manually). The timing matters."),
        "opt:d": fb("incorrect", "A crash would replay a whole day of events."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 6. Architecture
export const practiceArchitecture: SessionItem = {
  kind: "session",
  title: "Practice: split it, or not?",
  summary: "Choose an architecture for four organisations and match architecture smells to fixes.",
  minutes: 9,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "which-architecture",
      type: "interactive",
      title: "Which architecture?",
      prompt_md: "Pick the best starting point for each situation.",
      interactive_id: "scenario-picker",
      concept: "Architecture styles",
      props: {
        eyebrow: "Best fit",
        options: [
          { id: "modmono", label: "Modular monolith" },
          { id: "micro", label: "Microservices" },
          { id: "serverless", label: "Serverless functions" },
          { id: "strangler", label: "Strangler-fig migration" },
        ],
        rounds: [
          { scenario: "A 6-person startup building its first product, with a lot of unknowns.", answer: "modmono", why: "Fast to change, one deploy, and clean module seams if you ever need to split." },
          { scenario: "A 12-year-old monolith; 200 engineers trip over each other; you can't stop shipping features.", answer: "strangler", why: "Carve capabilities out one by one behind the same front door, without a risky big-bang rewrite." },
          { scenario: "15 teams with clear domains (payments, dispatch, catalogue) that need to deploy independently many times a day.", answer: "micro", why: "Team autonomy and independent deploys justify the operational cost." },
          { scenario: "A webhook handler that runs a few hundred times a day and resizes an image.", answer: "serverless", why: "Spiky, low-volume, event-driven work: pay per call, no servers to run." },
        ],
      },
      hints: ["Architecture follows team size and change patterns, not fashion."],
      takeaway_md: "Start **modular monolith**; move to **microservices** when teams need independence; migrate with the **strangler fig**; use **serverless** for spiky event-driven tasks.",
      feedback: {
        correct: fb("correct", "Fits the team and the problem."),
        "chose:modmono": fb("incorrect", "A modular monolith is a great default. Does this situation have a reason to go beyond it, or a migration problem?"),
        "chose:micro": fb("incorrect", "Microservices add network calls, distributed data and operations work. Is that justified here?"),
        "chose:serverless": fb("incorrect", "Serverless suits spiky, event-driven work, not a whole product or a large migration."),
        "chose:strangler": fb("incorrect", "The strangler fig is a migration path. Is there a legacy system to migrate?"),
      },
    },
    {
      id: "smells",
      type: "interactive",
      title: "Smell → fix",
      prompt_md: "Drag each fix onto the architecture smell it cures.",
      interactive_id: "match-zones",
      concept: "Microservice smells",
      props: {
        eyebrow: "Smell → fix",
        zones: [
          { id: "distmono", label: "Every release needs 5 services deployed together" },
          { id: "shareddb", label: "Four services write the same orders table" },
          { id: "chatty", label: "The home screen makes 38 calls to 9 services" },
          { id: "cascade", label: "A slow recommendations service takes down checkout" },
        ],
        items: [
          { id: "cascade", label: "Timeouts, breakers, bulkheads, fallbacks", zone: "cascade" },
          { id: "distmono", label: "Re-draw boundaries by capability; async events; versioned contracts", zone: "distmono" },
          { id: "chatty", label: "Backend-for-frontend or a denormalised read model", zone: "chatty" },
          { id: "shareddb", label: "Database per service; integrate via APIs and events", zone: "shareddb" },
        ],
      },
      hints: ["Coupling in deploys, in data, in calls, and in failures each has its own fix."],
      takeaway_md: "Independent deploys need independent **boundaries**, **data**, and **failure isolation**. Without them you have a distributed monolith.",
      feedback: {
        correct: fb("correct", "All four matched."),
        incomplete: fb("neutral", "Right so far. Place the rest."),
        "wrong:distmono": fb("incorrect", "Lock-step deploys mean the boundaries are wrong."),
        "wrong:shareddb": fb("incorrect", "Shared tables couple services through data. Give each its own."),
        "wrong:chatty": fb("incorrect", "Aggregate the calls closer to the client, or precompute the view."),
        "wrong:cascade": fb("incorrect", "Failure isolation patterns stop one slow service dragging others down."),
      },
    },
    {
      id: "check-cqrs",
      type: "check",
      title: "Quick check",
      concept: "CQRS",
      question: {
        type: "single",
        prompt: "What's the main cost you accept with a CQRS read model fed by events?",
        options: [
          { id: "a", text: "Writes become non-transactional" },
          { id: "b", text: "The read model is eventually consistent: it lags behind the write model" },
          { id: "c", text: "You can't use SQL" },
          { id: "d", text: "Reads become slower" },
        ],
        correct: ["b"],
        explanation: "The projection updates after the event is processed, so reads can be slightly behind. Design the UI for it.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Usually milliseconds to seconds, and it must be designed for."),
        "opt:a": fb("incorrect", "The write model stays transactional."),
        "opt:c": fb("incorrect", "Read models can be in any store, including SQL."),
        "opt:d": fb("incorrect", "The point is faster reads, shaped for each query."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 7. Resilience
export const practiceResilience: SessionItem = {
  kind: "session",
  title: "Practice: stop the retry storm",
  summary: "Make a system recover from an outage, then choose a DR pattern for four RPO/RTO targets.",
  minutes: 12,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "stop-storm",
      type: "interactive",
      title: "Recover after the outage",
      prompt_md: "Change the retry setup, then **Run the outage**. The database must recover, and you must keep at least one retry.",
      interactive_id: "sd-retry-storm",
      props: { goal: true, layers: 3, retries: 2 },
      concept: "Retry storms",
      hints: [
        "Worst case calls = (retries + 1)^layers. Reduce one of those, or stop calling during the outage.",
        "A circuit breaker stops calls while the dependency is failing. Jitter plus a budget also works.",
      ],
      takeaway_md: "Retries multiply across layers and can keep a recovered dependency down (**metastable failure**). Retry at **one layer**, with **backoff + jitter + a budget**, behind a **circuit breaker**.",
      feedback: {
        correct: fb("correct", "Recovered, with retries still protecting you from blips."),
        storm: fb("incorrect", "The database is still buried in retries after it came back.", "Try a circuit breaker, or retrying at only one layer."),
        "no-retries": fb("neutral", "It recovers, but with zero retries every transient blip becomes a user-facing error. Keep at least one retry."),
      },
    },
    {
      id: "dr-pattern",
      type: "interactive",
      title: "Which DR pattern?",
      prompt_md: "Pick the cheapest pattern that meets the targets.",
      interactive_id: "scenario-picker",
      concept: "Disaster recovery",
      props: {
        eyebrow: "Cheapest that meets it",
        ranked: true,
        options: [
          { id: "backup", label: "Backup & restore", desc: "RPO/RTO: hours" },
          { id: "pilot", label: "Pilot light", desc: "data replicated; minimal compute" },
          { id: "warm", label: "Warm standby", desc: "scaled-down full copy running" },
          { id: "active", label: "Active-active", desc: "both regions serve traffic" },
        ],
        rounds: [
          { scenario: "Internal reporting tool. RPO 24 h, RTO 1 day.", answer: "backup", why: "Restoring from backups meets day-scale targets at the lowest cost." },
          { scenario: "Order history service. RPO 5 min, RTO 1 hour.", answer: "pilot", why: "Replicated data plus compute you scale up on failover meets an hour-scale RTO." },
          { scenario: "Checkout. RPO < 1 min, RTO < 15 min.", answer: "warm", why: "A running standby can take traffic within minutes after DNS failover." },
          { scenario: "A global login service that must not notice a region failing. RTO ≈ 0.", answer: "active", why: "Only serving from both regions all the time gives near-zero RTO." },
        ],
      },
      hints: ["Each step up the list cuts RTO and RPO, and costs more."],
      takeaway_md: "Pick the cheapest DR pattern that meets the **RPO/RTO** the business needs, and drill it, because untested failover doesn't work.",
      feedback: {
        correct: fb("correct", "Meets the targets without overspending."),
        "too-much": fb("incorrect", "That meets the targets, but costs more than needed. Look for something cheaper."),
        "too-little": fb("incorrect", "That can't meet these RPO/RTO targets. You need something faster."),
      },
    },
    {
      id: "check-bulkhead",
      type: "check",
      title: "Quick check",
      concept: "Bulkheads",
      question: {
        type: "single",
        prompt: "The recommendations API hangs, and checkout requests start timing out because all 200 threads are waiting on recommendations. Which pattern prevents this?",
        options: [
          { id: "a", text: "More retries on recommendations" },
          { id: "b", text: "Bulkheads: a separate, small connection pool for recommendations, so it can't consume checkout's capacity" },
          { id: "c", text: "Sticky sessions" },
          { id: "d", text: "A bigger thread pool" },
        ],
        correct: ["b"],
        explanation: "Isolating each dependency's resources keeps one failure from draining shared capacity. Pair it with timeouts and a fallback.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Compartments keep the leak contained."),
        "opt:a": fb("incorrect", "More retries means more threads stuck on the hung dependency."),
        "opt:c": fb("incorrect", "Unrelated to resource exhaustion."),
        "opt:d": fb("incorrect", "A bigger pool just takes longer to fill with stuck calls."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 8. Data at scale
export const practiceDataAtScale: SessionItem = {
  kind: "session",
  title: "Practice: anomalies, locks and stampedes",
  summary: "Match anomalies to the isolation levels that prevent them, and choose locking strategies.",
  minutes: 10,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "anomalies",
      type: "interactive",
      title: "Anomaly → what it is",
      prompt_md: "Drag each anomaly onto its description.",
      interactive_id: "match-zones",
      concept: "Isolation anomalies",
      props: {
        eyebrow: "Anomaly → description",
        zones: [
          { id: "dirty", label: "You read a change that's later rolled back" },
          { id: "nonrep", label: "The same row, read twice in one transaction, has changed" },
          { id: "lost", label: "Two read-modify-write cycles overlap; one update vanishes" },
          { id: "skew", label: "Two transactions each check \"someone else is on call\", then both go off call" },
        ],
        items: [
          { id: "skew", label: "Write skew", zone: "skew" },
          { id: "dirty", label: "Dirty read", zone: "dirty" },
          { id: "lost", label: "Lost update", zone: "lost" },
          { id: "nonrep", label: "Non-repeatable read", zone: "nonrep" },
        ],
      },
      hints: ["Write skew involves two transactions writing **different** rows based on the same check."],
      takeaway_md: "Read committed stops dirty reads; snapshot/repeatable read stops non-repeatable reads; **only serializable** (or explicit locks) stops write skew. Lost updates need atomic updates, locks, or version checks.",
      feedback: {
        correct: fb("correct", "All four matched."),
        incomplete: fb("neutral", "Right so far. Place the rest."),
        "wrong:dirty": fb("incorrect", "Dirty read = seeing uncommitted data."),
        "wrong:nonrep": fb("incorrect", "Non-repeatable read = one row changes between two reads."),
        "wrong:lost": fb("incorrect", "Lost update = overlapping read-modify-write overwrites a change."),
        "wrong:skew": fb("incorrect", "Write skew = a shared check, then writes to different rows that together break a rule."),
      },
    },
    {
      id: "locking",
      type: "interactive",
      title: "Which concurrency control?",
      prompt_md: "Pick the best approach.",
      interactive_id: "scenario-picker",
      concept: "Locking",
      props: {
        eyebrow: "Best approach",
        options: [
          { id: "atomic", label: "Atomic conditional UPDATE" },
          { id: "optimistic", label: "Optimistic (version column)" },
          { id: "pessimistic", label: "Pessimistic (SELECT … FOR UPDATE)" },
        ],
        rounds: [
          { scenario: "Decrement stock by 1, but never below zero, at 2,000 orders/s during a sale.", answer: "atomic", why: "`UPDATE … SET stock = stock - 1 WHERE id = ? AND stock > 0` is one atomic step: no read-then-write race, no long locks." },
          { scenario: "Two editors occasionally edit the same restaurant profile in a CMS; conflicts are rare.", answer: "optimistic", why: "Rare conflicts → don't lock; detect them with a version and ask the user to merge." },
          { scenario: "Move money between two wallets, reading both balances and applying business rules in one short transaction.", answer: "pessimistic", why: "Lock both rows (in a consistent order, to avoid deadlocks) for the short transaction." },
        ],
      },
      hints: ["If the whole change fits in one statement, let the database do it atomically."],
      takeaway_md: "Prefer **one atomic statement**; use **optimistic** checks when conflicts are rare; take **pessimistic** locks for short multi-row transactions, always in a consistent order.",
      feedback: {
        correct: fb("correct", "Right tool."),
        "chose:atomic": fb("incorrect", "An atomic UPDATE works when the whole change fits in one statement. Does this one?"),
        "chose:optimistic": fb("incorrect", "Optimistic locking retries on conflict, which is painful when conflicts are frequent or the logic spans rows."),
        "chose:pessimistic": fb("incorrect", "Locks cost waiting and risk deadlocks. Is there a lighter way here?"),
      },
    },
    {
      id: "check-stampede",
      type: "check",
      title: "Quick check",
      concept: "Caching at scale",
      question: {
        type: "multiple",
        prompt: "Which techniques prevent a cache **stampede** on a hot key? (Choose three.)",
        options: [
          { id: "a", text: "Single-flight: one request rebuilds, the others wait" },
          { id: "b", text: "Stale-while-revalidate" },
          { id: "c", text: "TTL jitter / probabilistic early refresh" },
          { id: "d", text: "Shorter TTLs on the hot key" },
        ],
        correct: ["a", "b", "c"],
        explanation: "Shorter TTLs make expiry happen *more* often, so stampedes become more frequent.",
      },
      feedback: {
        correct: fb("correct", "Yes. Coalesce rebuilds, serve stale briefly, and spread expiries."),
        incorrect: fb("incorrect", "Which option makes the hot key expire more often?"),
        "opt:a": fb("correct", "Yes: one rebuild instead of thousands."),
        "opt:b": fb("correct", "Yes: readers get the slightly old value while one refresh runs."),
        "opt:c": fb("correct", "Yes: keys stop expiring all at once."),
        "opt:d": fb("incorrect", "Shorter TTLs make the hot key expire more often, so stampedes happen more often."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 9. Geo, search, probabilistic
export const practiceGeoProbabilistic: SessionItem = {
  kind: "session",
  title: "Practice: the right structure for the question",
  summary: "Choose between Bloom filters, HyperLogLog, count-min sketches and exact sets, and design nearby search.",
  minutes: 9,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "structure",
      type: "interactive",
      title: "Which data structure?",
      prompt_md: "Pick the structure that answers the question in the least memory.",
      interactive_id: "scenario-picker",
      concept: "Probabilistic structures",
      props: {
        eyebrow: "Best structure",
        options: [
          { id: "bloom", label: "Bloom filter", desc: "\"definitely not\" / \"maybe\"" },
          { id: "hll", label: "HyperLogLog", desc: "~count distinct in 12 KB" },
          { id: "cms", label: "Count-min sketch", desc: "approx frequency / top-K" },
          { id: "set", label: "Exact hash set", desc: "precise, memory grows" },
        ],
        rounds: [
          { scenario: "A crawler must skip URLs it has already fetched, out of 5 billion.", answer: "bloom", why: "Membership with no false negatives in a few GB; a \"maybe\" can be double-checked." },
          { scenario: "Daily **unique visitors** per restaurant page, for 300,000 pages.", answer: "hll", why: "~12 KB per counter, about 1% error, and sketches merge across days." },
          { scenario: "The **top 20 trending searches** in the last 10 minutes.", answer: "cms", why: "Frequency estimates in fixed memory plus a heap give heavy hitters." },
          { scenario: "Which of the 40 admin accounts currently have 2FA disabled?", answer: "set", why: "Tiny and must be exact: a plain set." },
        ],
      },
      hints: ["Membership, cardinality or frequency? And does it need to be exact?"],
      takeaway_md: "Bloom = **membership**, HyperLogLog = **cardinality**, count-min = **frequency**. Use exact structures when the data is small or errors are unacceptable.",
      feedback: {
        correct: fb("correct", "Right structure, smallest memory."),
        "chose:bloom": fb("incorrect", "A Bloom filter only answers \"have I seen this?\"."),
        "chose:hll": fb("incorrect", "HyperLogLog only counts distinct items."),
        "chose:cms": fb("incorrect", "A count-min sketch estimates frequencies."),
        "chose:set": fb("incorrect", "An exact set works, but costs far more memory than this question needs."),
      },
    },
    {
      id: "geo",
      type: "interactive",
      title: "Nearby search decisions",
      prompt_md: "Pick the best answer.",
      interactive_id: "scenario-picker",
      concept: "Geo-indexing",
      props: {
        eyebrow: "Best answer",
        rounds: [
          {
            scenario: "You index riders in 2.5 km cells and need riders within 2 km of a restaurant. Which cells do you search?",
            options: [{ id: "a", label: "Only the restaurant's cell" }, { id: "b", label: "The restaurant's cell + its 8 neighbours, then filter by real distance" }, { id: "c", label: "Every cell in the city" }, { id: "d", label: "The 4 cells to the north" }],
            answer: "b",
            why: "Near an edge, close riders sit in neighbouring cells. Then a precise distance filter.",
          },
          {
            scenario: "160,000 riders send GPS every 4 s. Where do the **latest positions** live?",
            options: [{ id: "a", label: "A Postgres row update per ping" }, { id: "b", label: "Redis (GEO or cell → set) with a short TTL; the history stream goes to Kafka" }, { id: "c", label: "S3" }, { id: "d", label: "The search index" }],
            answer: "b",
            why: "~40k writes/s of ephemeral data: in memory with expiry; history goes to a stream for analytics.",
          },
          {
            scenario: "A rider's GPS update with timestamp 10:00:04 arrives **after** one stamped 10:00:08.",
            options: [{ id: "a", label: "Apply it: it's the newest message received" }, { id: "b", label: "Ignore it: it's older than the stored position" }, { id: "c", label: "Average the two" }, { id: "d", label: "Reject the rider" }],
            answer: "b",
            why: "Mobile networks reorder messages, so keep the newest **event time**, not the newest arrival.",
          },
        ],
      },
      hints: ["Think about cell edges, write volume, and event time vs arrival time."],
      takeaway_md: "Search the **cell + neighbours**, keep live positions **in memory with TTLs**, and order updates by **event time**.",
      feedback: pickFeedback("Think about what happens at cell edges, how many writes per second there are, and when an update actually happened."),
    },
    {
      id: "check-bloom",
      type: "check",
      title: "Quick check",
      concept: "Bloom filters",
      question: {
        type: "single",
        prompt: "A Bloom filter says an item is **not** in the set. How sure can you be?",
        options: [
          { id: "a", text: "Certain: Bloom filters have no false negatives" },
          { id: "b", text: "About 99% sure" },
          { id: "c", text: "It depends on the number of hash functions" },
          { id: "d", text: "Not at all: \"not\" answers are random" },
        ],
        correct: ["a"],
        explanation: "If any of the item's bits is 0, it was never added. Errors only go one way: false positives.",
      },
      feedback: {
        "opt:a": fb("correct", "Yes. \"No\" is definite; \"maybe\" might be wrong."),
        "opt:b": fb("incorrect", "The uncertainty is only on \"maybe\" answers."),
        "opt:c": fb("incorrect", "The number of hashes affects the false-positive rate, not \"no\" answers."),
        "opt:d": fb("incorrect", "\"No\" answers are the reliable ones."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 10. Security at scale
export const practiceSecurityScale: SessionItem = {
  kind: "session",
  title: "Practice: flows, zero trust and stolen tokens",
  summary: "Choose OAuth flows, match zero-trust controls to threats, and handle refresh-token reuse.",
  minutes: 9,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "oauth-flow",
      type: "interactive",
      title: "Which OAuth flow?",
      prompt_md: "Pick the right grant for each client.",
      interactive_id: "scenario-picker",
      concept: "OAuth 2.0 / OIDC",
      props: {
        eyebrow: "Grant type",
        options: [
          { id: "pkce", label: "Authorization code + PKCE" },
          { id: "client", label: "Client credentials" },
          { id: "device", label: "Device code" },
        ],
        rounds: [
          { scenario: "The customer mobile app signs users in with \"Continue with Google\".", answer: "pkce", why: "User sign-in from a public client: authorization code + PKCE (plus OIDC for the ID token)." },
          { scenario: "The nightly settlement job calls the payments API. No user is involved.", answer: "client", why: "Machine-to-machine: client credentials with a narrowly scoped token." },
          { scenario: "Signing in on a smart TV app that has no keyboard.", answer: "device", why: "Show a short code and URL; the user approves on their phone." },
          { scenario: "A single-page web app in the browser that calls your API for the logged-in user.", answer: "pkce", why: "Browsers are public clients too. The implicit flow is deprecated; use code + PKCE." },
        ],
      },
      hints: ["Is there a user? Can the client keep a secret? Does it have a browser and keyboard?"],
      takeaway_md: "**Code + PKCE** for any user-facing app, **client credentials** for services, **device code** for input-limited devices. Implicit and password grants are deprecated.",
      feedback: {
        correct: fb("correct", "Right grant."),
        "chose:pkce": fb("incorrect", "Code + PKCE needs a user signing in through a browser. Is there one here?"),
        "chose:client": fb("incorrect", "Client credentials represent a service, not a user, and need a secret the client can keep."),
        "chose:device": fb("incorrect", "The device flow is for devices without a usable browser or keyboard."),
      },
    },
    {
      id: "zero-trust",
      type: "interactive",
      title: "Threat → control",
      prompt_md: "Drag each control onto the threat it addresses.",
      interactive_id: "match-zones",
      concept: "Zero trust",
      props: {
        eyebrow: "Threat → control",
        zones: [
          { id: "lateral", label: "An attacker in one compromised pod calls the payments service" },
          { id: "secrets", label: "A database password leaks from an old config file" },
          { id: "webhook", label: "Someone POSTs a fake \"payment captured\" webhook" },
          { id: "tenant", label: "Tenant A's API key reads tenant B's invoices" },
        ],
        items: [
          { id: "webhook", label: "HMAC signature + timestamp tolerance + event dedupe", zone: "webhook" },
          { id: "lateral", label: "mTLS identities + service-level authorization policy", zone: "lateral" },
          { id: "tenant", label: "tenant_id on every row + row-level security + cross-tenant tests", zone: "tenant" },
          { id: "secrets", label: "Secrets manager with short-lived, rotated credentials", zone: "secrets" },
        ],
      },
      hints: ["Each threat targets a different trust boundary: network, credentials, partners, tenants."],
      takeaway_md: "Authenticate **every** caller (mTLS), authorize per service and per tenant, rotate secrets, and verify everything that arrives from outside.",
      feedback: {
        correct: fb("correct", "All four matched."),
        incomplete: fb("neutral", "Right so far. Place the rest."),
        "wrong:lateral": fb("incorrect", "Service identity (mTLS) and per-service authorization stop lateral movement."),
        "wrong:secrets": fb("incorrect", "Short-lived, rotated secrets limit what a leak is worth."),
        "wrong:webhook": fb("incorrect", "Signatures, timestamps and dedupe prove a webhook is genuine and fresh."),
        "wrong:tenant": fb("incorrect", "Tenant isolation must be enforced in the data layer."),
      },
    },
    {
      id: "check-reuse",
      type: "check",
      title: "Quick check",
      concept: "Refresh-token rotation",
      question: {
        type: "single",
        prompt: "With refresh-token rotation, a refresh token that was **already used** is presented again. What should the server do?",
        options: [
          { id: "a", text: "Issue a new access token; it's a valid token" },
          { id: "b", text: "Treat it as theft: revoke the whole token family and require a fresh login" },
          { id: "c", text: "Ignore the request" },
          { id: "d", text: "Extend the token's expiry" },
        ],
        correct: ["b"],
        explanation: "Reuse means two parties hold the same token, one of them an attacker. Revoking the family cuts both off; the real user simply logs in again.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Reuse detection is the point of rotation."),
        "opt:a": fb("incorrect", "That hands the attacker a fresh token."),
        "opt:c": fb("incorrect", "The attacker may still hold a valid newer token. Revoke the family."),
        "opt:d": fb("incorrect", "That rewards the thief."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 11. Operating at scale
export const practiceOperations: SessionItem = {
  kind: "session",
  title: "Practice: burn rates and canary verdicts",
  summary: "Decide what each burn rate means, judge canaries like an automated analyser, and order a schema change.",
  minutes: 10,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "burn",
      type: "interactive",
      title: "Page, ticket or nothing?",
      prompt_md: "SLO 99.9% (30 days). Apply the multi-window policy.",
      interactive_id: "scenario-picker",
      concept: "Burn-rate alerts",
      props: {
        eyebrow: "Alert",
        options: [
          { id: "page", label: "Page" },
          { id: "ticket", label: "Ticket" },
          { id: "none", label: "No alert" },
        ],
        rounds: [
          { scenario: "Burn rate **18** over the last 1 h and **22** over the last 5 min.", answer: "page", why: "Both windows are above 14.4: a fast burn that's still happening." },
          { scenario: "Burn rate **16** over the last 1 h, but **0.4** over the last 5 min.", answer: "none", why: "It was bad, but it has stopped: the short window says the problem is over. (The 6 h rule may still catch it.)" },
          { scenario: "Burn rate **7** over 6 h and **8** over 30 min.", answer: "page", why: "That's the second paging rule: burn > 6 over 6 h and 30 min (5% of the budget in 6 h)." },
          { scenario: "Burn rate **1.5** over 3 days and **2** over 6 h.", answer: "ticket", why: "A slow leak: worth fixing this week, not at 3 a.m." },
        ],
      },
      hints: ["Page: 14.4× (1 h & 5 min) or 6× (6 h & 30 min). Ticket: 1× (3 days & 6 h)."],
      takeaway_md: "Long window = **significant**, short window = **still happening**. Fast burns page; slow leaks become tickets.",
      feedback: {
        correct: fb("correct", "Right severity."),
        "chose:page": fb("incorrect", "Paging needs both windows above the threshold. Is the problem still happening and significant?"),
        "chose:ticket": fb("incorrect", "Check the thresholds: this may be urgent, or may not need anything."),
        "chose:none": fb("incorrect", "This crosses a threshold in both windows."),
      },
    },
    {
      id: "canary-verdict",
      type: "interactive",
      title: "Judge the canary",
      prompt_md: "Baseline: **0.2%** errors, p99 **180 ms**. Apply the rules: ≥ 500 requests; errors > 2× baseline + 0.1 pp; p99 > 1.2× baseline.",
      interactive_id: "scenario-picker",
      concept: "Canary analysis",
      props: {
        eyebrow: "Verdict",
        options: [
          { id: "promote", label: "Promote" },
          { id: "rollerr", label: "Roll back: errors" },
          { id: "rolllat", label: "Roll back: latency" },
          { id: "wait", label: "Wait" },
        ],
        rounds: [
          { scenario: "Canary: 2,000 requests, **0.25%** errors, p99 **190 ms**.", answer: "promote", why: "0.25% < 0.5% (2 × 0.2 + 0.1), and 190 < 216 ms." },
          { scenario: "Canary: 3,000 requests, **0.9%** errors, p99 **185 ms**.", answer: "rollerr", why: "0.9% > 0.5%." },
          { scenario: "Canary: 120 requests, 0 errors, p99 **150 ms**.", answer: "wait", why: "Too little traffic to judge anything yet." },
          { scenario: "Canary: 5,000 requests, **0.3%** errors, p99 **260 ms**.", answer: "rolllat", why: "Errors are fine, but 260 > 216 ms (1.2 × 180)." },
        ],
      },
      hints: ["Order matters: traffic first, then errors, then latency."],
      takeaway_md: "Compare the canary with a **concurrent baseline**, require enough traffic, then check errors and latency. Automate the verdict.",
      feedback: {
        correct: fb("correct", "Same verdict an automated analyser would give."),
        "chose:promote": fb("incorrect", "Check all three rules, in order."),
        "chose:rollerr": fb("incorrect", "Compute the error threshold: 2 × 0.2% + 0.1% = 0.5%."),
        "chose:rolllat": fb("incorrect", "Compute the latency threshold: 1.2 × 180 = 216 ms."),
        "chose:wait": fb("incorrect", "Is there enough traffic (≥ 500) to judge?"),
      },
    },
    {
      id: "check-migration",
      type: "check",
      title: "Quick check",
      concept: "Schema migrations",
      question: {
        type: "single",
        prompt: "You're renaming `orders.addr` to `orders.delivery_address` on a busy table. Which order is safe?",
        options: [
          { id: "a", text: "Rename the column, then deploy the code that uses the new name" },
          { id: "b", text: "Add the new column and write both → backfill → read from the new one → (later) drop the old one" },
          { id: "c", text: "Drop the old column, then add the new one" },
          { id: "d", text: "Deploy the new code first, then rename" },
        ],
        correct: ["b"],
        explanation: "Expand-and-contract keeps old and new code working at every step, so deploys and rollbacks stay safe.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Expand, migrate, switch, contract."),
        "opt:a": fb("incorrect", "Code still running the old version breaks the moment the rename lands."),
        "opt:c": fb("incorrect", "That loses data and breaks running code."),
        "opt:d": fb("incorrect", "The new code fails until the rename happens, and rolling back gets messy."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── 12. Interview mastery
export const practiceSeniorInterview: SessionItem = {
  kind: "session",
  title: "Practice: drive a senior interview",
  summary: "Pick the deep dive for six classic questions, then choose the strongest trade-off statement.",
  minutes: 10,
  required: true,
  settings: SETTINGS,
  scenes: [
    {
      id: "deep-dive",
      type: "interactive",
      title: "Where's the hard part?",
      prompt_md: "Pick the deep dive that wins each interview.",
      interactive_id: "scenario-picker",
      concept: "Choosing the deep dive",
      props: {
        eyebrow: "Best deep dive",
        rounds: [
          {
            scenario: "Design **WhatsApp**.",
            options: [{ id: "a", label: "The login page" }, { id: "b", label: "Connection servers, per-chat ordering and offline delivery" }, { id: "c", label: "Profile photo storage" }, { id: "d", label: "The settings screen" }],
            answer: "b",
          },
          {
            scenario: "Design **BookMyShow** (movie tickets).",
            options: [{ id: "a", label: "Seat holds with expiry, double-booking prevention, flash-sale admission" }, { id: "b", label: "Movie poster CDN" }, { id: "c", label: "User reviews" }, { id: "d", label: "Email templates" }],
            answer: "a",
          },
          {
            scenario: "Design a **rate limiter** service.",
            options: [{ id: "a", label: "Dashboard UI" }, { id: "b", label: "Atomic counters in Redis, algorithm choice, behaviour when Redis is down" }, { id: "c", label: "Billing" }, { id: "d", label: "User sign-up" }],
            answer: "b",
          },
          {
            scenario: "Design **Google Docs**.",
            options: [{ id: "a", label: "File icons" }, { id: "b", label: "Sharing emails" }, { id: "c", label: "Concurrent editing with OT or CRDTs, plus WebSocket broadcast" }, { id: "d", label: "Font rendering" }],
            answer: "c",
          },
          {
            scenario: "Design **Dropbox**.",
            options: [{ id: "a", label: "Chunked, deduplicated uploads and sync conflict handling" }, { id: "b", label: "Pricing page" }, { id: "c", label: "Login with Google" }, { id: "d", label: "Dark mode" }],
            answer: "a",
          },
        ],
      },
      hints: ["The hard part is what's unique to this product, where naive designs fail."],
      takeaway_md: "Name the hard part early and propose it: *\"The hardest parts are X and Y. Shall I start with X?\"*",
      feedback: pickFeedback("That's a standard part of most apps. Where would a naive design fail for **this** product?"),
    },
    {
      id: "tradeoff",
      type: "interactive",
      title: "The strongest answer",
      prompt_md: "Pick the answer a senior interviewer scores highest.",
      interactive_id: "scenario-picker",
      concept: "Communicating trade-offs",
      props: {
        eyebrow: "Strongest answer",
        rounds: [
          {
            scenario: "\"Why Kafka here?\"",
            options: [
              { id: "a", label: "\"It's the industry standard.\"" },
              { id: "b", label: "\"Three teams consume order events independently, analytics needs 7-day replay, and per-order ordering matters, so a partitioned log keyed by order id. If we only had one consumer, SQS would be simpler.\"" },
              { id: "c", label: "\"It's fast.\"" },
            ],
            answer: "b",
          },
          {
            scenario: "\"What happens if Redis goes down?\"",
            options: [
              { id: "a", label: "\"Redis doesn't go down.\"" },
              { id: "b", label: "\"Replicas fail over in seconds. During a cold start we throttle misses to Postgres (it handles ~15% of peak reads) and shed recommendations first; the rate limiter fails open with a local backstop.\"" },
              { id: "c", label: "\"We'd restart it.\"" },
            ],
            answer: "b",
          },
          {
            scenario: "\"Would you use microservices?\"",
            options: [
              { id: "a", label: "\"Yes, always.\"" },
              { id: "b", label: "\"No, never.\"" },
              { id: "c", label: "\"Not at launch: one team, a modular monolith. Once dispatch and payments have separate teams and scaling needs, I'd strangle them out first.\"" },
            ],
            answer: "c",
          },
        ],
      },
      hints: ["Strong answers tie the choice to requirements and numbers, name the alternative, and say when they'd change their mind."],
      takeaway_md: "**Choice + reason (numbers/requirements) + alternative + when you'd switch.** That shape turns a box into a decision.",
      feedback: pickFeedback("A senior answer ties the choice to this system's requirements and numbers, and names the alternative."),
    },
    {
      id: "check-scope",
      type: "check",
      title: "Quick check",
      concept: "Interview management",
      question: {
        type: "single",
        prompt: "It's minute 30 and you haven't discussed failures yet. What's the best move?",
        options: [
          { id: "a", text: "Keep polishing the API design" },
          { id: "b", text: "Signpost: \"Let me spend a few minutes on failures and bottlenecks\", then cover the top 3 risks" },
          { id: "c", text: "Ask the interviewer to extend the time" },
          { id: "d", text: "Skip failures; they're optional" },
        ],
        correct: ["b"],
        explanation: "Time management is part of the score. Proactively covering failure modes is one of the strongest senior signals.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. Manage the clock and volunteer the risks."),
        "opt:a": fb("incorrect", "Polishing the easy part while skipping failures is a classic way to lose points."),
        "opt:c": fb("incorrect", "Manage the time you have."),
        "opt:d": fb("incorrect", "Failure handling is core to senior-level system design."),
      },
    },
  ],
};
