// System Design Foundations (Level 1: beginner → intermediate). Course seed for DevTrackAcademy Learn.
//
// Registered in content/courses.ts. Articles are Markdown files in ./articles, loaded with the shared
// loader from content/github-foundations/load-article.ts (::: callouts, ::video, ::interactive).
// Labs live in labs/sd1-* and are referenced by slug. Interactive practice sessions are in
// ./sessions.ts and use the sd-* animations in content/interactives/.
// See ../COURSE-PLAN.md for the outline, the verification mix and the video scripts.

import { join } from "node:path";
import type { SeedCourse } from "../../courses";
import { loadArticle } from "../../github-foundations/load-article";
import {
  practiceApis,
  practiceCaching,
  practiceDatabases,
  practiceInterview,
  practiceLoadBalancing,
  practiceQueues,
  practiceReliability,
  practiceScale,
  practiceSecurity,
  practiceStorageSearch,
} from "./sessions";

const DIR = join(process.cwd(), "content", "system-design", "foundations", "articles");
const article = (file: string) => loadArticle(DIR, file);

export const systemDesignFoundations: SeedCourse = {
  slug: "system-design-foundations",
  title: "System Design Foundations",
  subtitle: "From one server to millions of users: the building blocks of every large system, from beginner to intermediate.",
  description: `Learn how real systems handle millions of users, one building block at a time. Each topic follows the same story: **a problem → the fix → the new problem that fix creates**. Then you build the mechanism yourself.

**What you'll do**

- Estimate traffic, servers and storage with back-of-envelope maths, then code the estimator
- Build the core of a **load balancer**, an **LRU cache with TTLs**, a **replica-aware database router**, an **idempotent queue worker** and a **token-bucket rate limiter**, all checked by hidden tests
- Design APIs that survive retries (idempotency keys, cursor pagination) and guard them against IDOR
- Tune live simulations: scale a fleet for a peak, drain a queue, tune a cache, survive a server crash
- Find a p95 latency and an incident's worst minute in real logs, in a Linux terminal
- Run the 45-minute interview framework and build a URL shortener as the capstone

**Prerequisites:** basic web development (HTTP, a backend, a SQL table) and enough Python to edit a small function. Next course: **System Design: Intermediate to Senior**.`,
  level: "beginner",
  tags: ["system-design", "architecture", "backend", "scalability", "interviews"],
  skills: [
    "System design fundamentals",
    "Capacity estimation",
    "API design",
    "Load balancing",
    "Caching",
    "Database scaling",
    "Message queues",
    "API security",
    "Rate limiting",
    "Observability",
  ],
  hours: 10,
  isFree: false,
  pricePaise: 49900,
  sections: [
    // ───────────────────────────────── 1
    {
      title: "Thinking at Scale",
      description: "Scaling up vs out, stateless servers, the vocabulary of latency and availability, and back-of-envelope estimation.",
      items: [
        { kind: "article", title: "Welcome: what system design is", summary: "How the course works and the building blocks you'll learn.", preview: true, minutes: 5, blocks: article("01-welcome.md") },
        { kind: "article", title: "Scaling up and scaling out", summary: "Vertical vs horizontal, stateless servers, p99, SLOs and nines.", preview: true, minutes: 9, blocks: article("02-scaling.md") },
        { kind: "article", title: "Back-of-envelope estimation", summary: "From daily users to peak QPS, servers and storage.", minutes: 8, blocks: article("03-estimation.md") },
        { kind: "lab", title: "Lab: Capacity estimator", summary: "Code QPS, server and storage estimates; hidden tests use other apps' numbers.", lab: "sd1-capacity-estimator", minutes: 20 },
        practiceScale,
        {
          kind: "quiz", title: "Quiz: Thinking at scale", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What must be true of app servers before you can scale them **horizontally** behind a load balancer?", options: ["They must be the biggest machines available", "They must be stateless: any server can handle any request", "They must share one disk", "They must use sticky sessions"], correct: [1], explanation: "If a server keeps sessions or files that others need, losing it (or routing elsewhere) breaks users. Keep state in Redis, the database or object storage." },
            { type: "single", prompt: "Your SLO is 99.9% availability. Roughly how much downtime does that allow per 30-day month?", options: ["~4 minutes", "~43 minutes", "~7 hours", "~3.6 days"], correct: [1], explanation: "0.1% of 30 × 24 × 60 = 43.2 minutes." },
            { type: "code_output", prompt: "Using the 10⁵-seconds-per-day shortcut: 20 million users × 50 requests per day. What's the average QPS? (Answer with a number.)", code: "daily_requests = 20_000_000 * 50\naverage_qps = daily_requests / 100_000\nprint(int(average_qps))", codeLanguage: "python", accepted: ["10000", "10,000"], explanation: "10⁹ requests ÷ 10⁵ s = 10,000 QPS on average; plan for 2–4× at peak." },
            { type: "single", prompt: "Why plan to run servers at **≤ 70%** at peak instead of 100%?", options: ["Servers are cheaper at 70%", "Latency rises steeply near full utilisation, and you must survive losing a server", "Load balancers can't send more than 70% of traffic", "It's required by the SLA"], correct: [1], explanation: "Queues build near 100%, so p99 explodes, and with no headroom a single failure overloads the rest." },
            { type: "multiple", prompt: "Which are **single points of failure**? (Choose two.)", options: ["The only database server, with no replica", "One of eight stateless app servers", "A single load balancer instance with no standby", "A cache cluster with replicas in three zones"], correct: [0, 2], explanation: "If one component's failure takes the whole system down, it's a SPOF. One app server out of eight isn't one." },
            { type: "single", prompt: "The average latency is fine, but some users complain. Which metric should you look at?", options: ["p50", "p99", "Average CPU", "Requests per second"], correct: [1], explanation: "Tail latency (p95/p99) shows the slowest requests, which averages hide." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 2
    {
      title: "How a Request Travels: Networking and APIs",
      description: "DNS, TCP/TLS, CDNs and gateways; API styles, status codes, cursor pagination and idempotency keys.",
      items: [
        { kind: "article", title: "From URL to response", summary: "Every hop a request takes, and the time each one adds.", minutes: 8, blocks: article("04-request-path.md") },
        { kind: "article", title: "Designing APIs that survive retries", summary: "REST, gRPC, WebSocket, SSE, webhooks; status codes; pagination; idempotency.", minutes: 10, blocks: article("05-api-design.md") },
        { kind: "lab", title: "Lab: Offset vs cursor pagination", summary: "Write both in SQL, with ties on timestamps and a hidden dataset.", lab: "sd1-cursor-pagination", minutes: 20 },
        practiceApis,
        {
          kind: "quiz", title: "Quiz: Networking and APIs", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A logged-in user requests an order that belongs to someone else. Which status code?", options: ["401", "403", "409", "500"], correct: [1], explanation: "401 = not authenticated. 403 = authenticated but not allowed. (Some APIs return 404 to hide that the order exists; 403 is the textbook answer.)" },
            { type: "single", prompt: "Why does offset pagination (`LIMIT 20 OFFSET 40`) show duplicates in a fast-moving feed?", options: ["Offsets are slow", "New rows shift everything down between page loads, so items move onto the next page", "SQL doesn't support offsets", "The database caches old pages"], correct: [1], explanation: "Cursor pagination asks for rows *after* the last item seen, which is stable when new rows arrive." },
            { type: "single", prompt: "Which protocol fits **live video calls**, where late data is useless?", options: ["TCP", "UDP", "SMTP", "FTP"], correct: [1], explanation: "UDP doesn't wait to retransmit lost packets; for live media a lost frame is better than a delayed one." },
            { type: "single", prompt: "An app retries `POST /v1/orders` after a timeout, but the first request had actually succeeded. What prevents a duplicate order?", options: ["HTTP/2", "An idempotency key the server remembers for ~24 h", "A 302 redirect", "A CDN"], correct: [1], explanation: "The server returns the original response for a repeated key instead of creating a new order." },
            { type: "single", prompt: "Where should static files (images, JS bundles) be served from?", options: ["The app servers", "The database", "A CDN, with long cache headers and hashed filenames", "The API gateway"], correct: [2], explanation: "The CDN serves them from near the user; hashed filenames make new deploys use new URLs." },
            { type: "multiple", prompt: "Which are good reasons to choose **gRPC**? (Choose two.)", options: ["Fast, typed calls between internal services", "Public APIs for third-party developers using curl", "Generated clients from a Protobuf contract", "Pushing notifications to browsers"], correct: [0, 2], explanation: "gRPC is great inside your system. Public APIs are usually REST; browser push uses SSE or WebSocket." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 3
    {
      title: "Load Balancing",
      description: "L4 vs L7, algorithms, health checks, connection draining and keeping the load balancer itself available.",
      items: [
        { kind: "article", title: "Load balancers", summary: "How traffic is spread, and how dead servers are skipped.", minutes: 8, blocks: article("06-load-balancing.md") },
        { kind: "lab", title: "Lab: Build a load balancer's brain", summary: "Round robin, health checks with 503s, least connections.", lab: "sd1-load-balancer", minutes: 25 },
        practiceLoadBalancing,
        {
          kind: "quiz", title: "Quiz: Load balancing", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Request times vary from 5 ms to 5 s. Which algorithm spreads load best?", options: ["Round robin", "Least connections", "IP hash", "Random"], correct: [1], explanation: "Least connections looks at how busy each server is; round robin ignores it." },
            { type: "single", prompt: "You want to route `/admin/*` to a separate cluster. Which load balancer?", options: ["L4", "L7", "DNS round robin", "Either works the same"], correct: [1], explanation: "Only an L7 load balancer reads HTTP paths." },
            { type: "single", prompt: "How does the load balancer stop sending traffic to a crashed server?", options: ["It can't, so a human must remove it", "Health checks: after 2–3 failed `/health` checks, the server is ejected", "The server sends a goodbye message", "Sticky sessions"], correct: [1], explanation: "Active health checks (plus passive error tracking) detect and eject dead servers in seconds." },
            { type: "single", prompt: "How do you stop the load balancer itself being a single point of failure?", options: ["Run it on a bigger machine", "An active-passive pair with a floating IP, or a managed multi-zone load balancer", "Remove it and let clients pick servers", "Restart it every night"], correct: [1], explanation: "Redundancy at the load balancer layer: managed LBs (ALB, Cloud LB) are multi-zone by design." },
            { type: "code_output", prompt: "Round robin over three servers, with s2 down. Which server gets the 4th request? (Answer like `s1`.)", code: "servers: s1, s2 (down), s3\nrequests: 1 → s1, 2 → s3, 3 → s1, 4 → ?", codeLanguage: "text", accepted: ["s3"], explanation: "Healthy servers alternate: s1, s3, s1, s3." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 4
    {
      title: "Caching and CDNs",
      description: "Cache-aside, write strategies, eviction and TTLs, stampedes and hot keys, and caching at the edge.",
      items: [
        { kind: "article", title: "Caching and CDNs", summary: "Cache layers, strategies, sizing and the failures to plan for.", minutes: 10, blocks: article("07-caching.md") },
        { kind: "lab", title: "Lab: A cache-aside LRU cache with TTLs", summary: "LRU eviction, expiry and invalidation on write, with hit statistics.", lab: "sd1-lru-cache", minutes: 25 },
        practiceCaching,
        {
          kind: "quiz", title: "Quiz: Caching", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "In cache-aside, what should the app do to the cache when it **updates** a menu item in the database?", options: ["Nothing; the TTL handles it", "Delete the key, so the next read reloads it", "Update the cache first, then the database", "Flush the whole cache"], correct: [1], explanation: "Deleting avoids races where an older value overwrites a newer one; the next read loads the truth." },
            { type: "single", prompt: "A popular key expires and thousands of requests hit the database at once. What is this called?", options: ["Cache penetration", "Cache stampede", "Hot partition", "Write-back"], correct: [1], explanation: "Fix it by letting one request rebuild (a lock or single-flight), refreshing ahead of expiry, and adding TTL jitter." },
            { type: "code_output", prompt: "An LRU cache with capacity 2 starts empty. Which key is evicted when C is read?", code: "get A   (miss, cached)\nget B   (miss, cached)\nget A   (hit)\nget C   (miss, cached → evicts ?)", codeLanguage: "text", accepted: ["B", "b"], explanation: "Reading A made it the most recently used, so B is the least recently used." },
            { type: "single", prompt: "What should **never** be served from a shared cache?", options: ["Restaurant photos", "The final price at checkout", "A list of cuisines", "The CSS bundle"], correct: [1], explanation: "Money-critical values must come from the source of truth at the moment of the transaction." },
            { type: "single", prompt: "With a 95% cache hit rate, roughly how many fewer reads reach the database?", options: ["5% fewer", "2× fewer", "20× fewer", "95× fewer"], correct: [2], explanation: "Only 5% (1 in 20) of reads miss, so database reads drop about 20×." },
            { type: "single", prompt: "How do CDNs serve a new version of `app.js` right after a deploy, even with long cache times?", options: ["They check the origin on every request", "Hashed filenames (`app.3f9a1c.js`): a new version gets a new URL", "They can't; users wait for the TTL", "By disabling caching for JavaScript"], correct: [1], explanation: "Content-hashed names never change, so they can be cached forever; HTML points at the new name." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 5
    {
      title: "Databases",
      description: "Choosing by access pattern, ACID, indexes, pooling, read replicas and lag, partitioning and sharding.",
      items: [
        { kind: "article", title: "Choosing a database", summary: "SQL, key-value, document, wide-column, graph, time-series, search, vector.", minutes: 8, blocks: article("08-choosing-a-database.md") },
        { kind: "article", title: "Scaling a database", summary: "Indexes → pooling → replicas → partitioning → sharding.", minutes: 10, blocks: article("09-scaling-databases.md") },
        { kind: "lab", title: "Lab: Route reads and writes across replicas", summary: "Primary writes, rotating reads, read-your-writes, lag-aware routing.", lab: "sd1-db-router", minutes: 25 },
        practiceDatabases,
        {
          kind: "quiz", title: "Quiz: Databases", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A user updates their profile and the next page shows the old name. The app reads from async replicas. What's the targeted fix?", options: ["Remove all replicas", "Read-your-writes: route that user's reads to the primary for a few seconds after their write", "Make the cache bigger", "Shard by user id"], correct: [1], explanation: "Only the writer needs to see their write immediately; everyone else can keep reading from replicas." },
            { type: "single", prompt: "Read replicas help you scale…", options: ["Writes", "Reads", "Both equally", "Storage per row"], correct: [1], explanation: "Every write still goes to the primary; replicas take read traffic." },
            { type: "single", prompt: "Which is usually a **bad** shard key for a global app?", options: ["user_id", "country", "conversation_id for chat", "order_id"], correct: [1], explanation: "A few countries dominate traffic, which creates hot shards. Keys with many distinct, evenly used values work best." },
            { type: "single", prompt: "80 app servers each open 20 database connections and Postgres refuses new ones. First fix?", options: ["Shard the database", "A connection pooler such as PgBouncer", "Add read replicas", "Increase the cache TTL"], correct: [1], explanation: "A pooler lets many app connections share a small number of database connections." },
            { type: "multiple", prompt: "Which are costs of adding an index? (Choose two.)", options: ["Writes get slower: every insert updates the index", "It uses extra storage", "Reads using it get slower", "It breaks transactions"], correct: [0, 1], explanation: "Indexes speed up the reads that use them, at a cost on writes and storage." },
            { type: "single", prompt: "Which store fits **orders and payments** best?", options: ["Redis", "A relational database like PostgreSQL", "Elasticsearch", "A time-series database"], correct: [1], explanation: "Transactions, constraints and correctness: relational." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 6
    {
      title: "Queues and Background Work",
      description: "Queues, pub/sub and logs; at-least-once delivery, idempotent consumers, retries and dead-letter queues.",
      items: [
        { kind: "article", title: "Queues: do it later, do it reliably", summary: "Async work, delivery guarantees, DLQs and back-pressure.", minutes: 9, blocks: article("10-queues.md") },
        { kind: "lab", title: "Lab: A queue worker that never double-sends", summary: "Idempotent consumers, bounded retries and a dead-letter queue.", lab: "sd1-job-queue", minutes: 25 },
        practiceQueues,
        {
          kind: "quiz", title: "Quiz: Queues", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Why put a queue between \"order placed\" and \"send receipt email\"?", options: ["Emails are more secure in a queue", "The order request returns fast, and a slow or failing email provider can't break ordering", "Queues make emails arrive faster", "It's required by SMTP"], correct: [1], explanation: "Decoupling keeps the critical path short and absorbs failures and spikes in side effects." },
            { type: "single", prompt: "Most queues deliver messages…", options: ["Exactly once", "At least once, so duplicates are possible", "At most once", "In strict global order"], correct: [1], explanation: "So consumers must be idempotent." },
            { type: "single", prompt: "A message fails every time it's processed (bad data). Without protection, what happens?", options: ["It's silently dropped", "It's retried forever, blocking a worker or the queue", "The queue fixes the data", "It's processed by every worker at once"], correct: [1], explanation: "Retry a few times with backoff, then move it to a dead-letter queue and alert." },
            { type: "single", prompt: "When should a worker **acknowledge** a message?", options: ["As soon as it's received", "Only after the work has succeeded", "Before calling external services", "Never; the queue deletes it automatically"], correct: [1], explanation: "If the worker crashes before acking, the queue redelivers, so work isn't lost." },
            { type: "single", prompt: "Which metric tells you users are waiting too long for background work?", options: ["CPU of the queue server", "The age of the oldest message (and queue depth)", "The number of topics", "Message size"], correct: [1], explanation: "Queue age is the delay users feel; alert on it and autoscale workers on depth." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 7
    {
      title: "Files and Search",
      description: "Object storage and presigned uploads, CDNs for media, inverted indexes, keeping search in sync, and typeahead.",
      items: [
        { kind: "article", title: "Object storage, CDNs and search", summary: "Where big files and searchable text belong, and how they stay in sync.", minutes: 9, blocks: article("11-storage-and-search.md") },
        { kind: "lab", title: "Lab: A typeahead that's kind to the server", summary: "Render results, debounce keystrokes, cache prefixes; checks count API calls.", lab: "sd1-typeahead", minutes: 25 },
        practiceStorageSearch,
        {
          kind: "quiz", title: "Quiz: Files and search", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Where should menu photos be stored?", options: ["In a BLOB column in Postgres", "In object storage (S3), with the key in the database, served via a CDN", "On each app server's disk", "In Redis"], correct: [1], explanation: "Object storage is cheap and durable, the CDN makes it fast, and the database stays lean." },
            { type: "single", prompt: "What does a presigned URL give the client?", options: ["Permanent admin access to the bucket", "Short-lived permission to upload or download one specific object, directly to storage", "A copy of the file", "A way to bypass the CDN"], correct: [1], explanation: "It keeps big uploads off your servers while staying narrowly scoped." },
            { type: "single", prompt: "What does an inverted index map?", options: ["Documents → their words", "Each word → the documents that contain it", "Users → their searches", "IDs → rows"], correct: [1], explanation: "That's how search engines find documents containing a word without scanning everything." },
            { type: "single", prompt: "Why debounce a search box by ~150 ms?", options: ["To make results more accurate", "To search once the user pauses instead of on every keystroke, cutting API calls", "To give the CDN time to load", "Browsers require it"], correct: [1], explanation: "Typing \"delhi\" fires 5 events; debouncing sends one search." },
            { type: "single", prompt: "The search index shows a restaurant that closed a minute ago. What's the safe design?", options: ["Trust the index", "Check the live status in the database before accepting the order", "Rebuild the index on every request", "Remove search"], correct: [1], explanation: "Indexes lag behind the source of truth; final decisions use the database." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 8
    {
      title: "Security Basics",
      description: "Authentication vs authorization, sessions and JWTs, ownership checks, data protection, and common attacks.",
      items: [
        { kind: "article", title: "Authentication, authorization and common attacks", summary: "Tokens, 401 vs 403, IDOR, encryption, secrets and OWASP basics.", minutes: 10, blocks: article("12-security-basics.md") },
        { kind: "lab", title: "Lab: Guard an API with signed tokens", summary: "Verify HMAC-signed expiring tokens, then check ownership and roles.", lab: "sd1-auth-guard", minutes: 25 },
        practiceSecurity,
        {
          kind: "quiz", title: "Quiz: Security", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Authentication answers… and authorization answers…", options: ["\"What may you do?\" / \"Who are you?\"", "\"Who are you?\" / \"What may you do?\"", "Both answer \"Who are you?\"", "\"Is the data encrypted?\" / \"Is the user logged in?\""], correct: [1], explanation: "AuthN = identity (401 when missing). AuthZ = permission (403 when denied)." },
            { type: "single", prompt: "What is an **IDOR** vulnerability?", options: ["A weak password", "Accessing another user's object by changing an id in the request, because ownership isn't checked", "A missing HTTPS certificate", "A SQL syntax error"], correct: [1], explanation: "Fix: check that the caller owns the resource on every request." },
            { type: "single", prompt: "How should passwords be stored?", options: ["Encrypted with AES", "As a slow, salted hash (bcrypt or argon2)", "In plain text in a secure database", "As a SHA-256 hash with no salt"], correct: [1], explanation: "Slow, salted hashes make stolen password tables very expensive to crack." },
            { type: "single", prompt: "Which stops SQL injection?", options: ["Escaping HTML output", "Parameterised queries", "HTTPS", "A CDN"], correct: [1], explanation: "Parameters keep user input as data, never as SQL code." },
            { type: "multiple", prompt: "Which make stolen access tokens less dangerous? (Choose two.)", options: ["Short expiry (~15 minutes)", "Rotating, revocable refresh tokens", "Putting the password inside the token", "Never expiring tokens"], correct: [0, 1], explanation: "Short-lived access tokens limit the window; rotation and revocation let you cut access off." },
            { type: "single", prompt: "Where should a database password live?", options: ["In the Git repo, in config.js", "In a secrets manager, injected at runtime", "In the JWT", "In a code comment"], correct: [1], explanation: "Secrets managers (Vault, AWS Secrets Manager) keep secrets out of code and allow rotation." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 9
    {
      title: "Keeping It Up and Seeing Inside",
      description: "Rate limits, timeouts, retries and breakers; metrics, logs and traces; alerting and safe deploys.",
      items: [
        { kind: "article", title: "Rate limits, timeouts and retries", summary: "Token buckets, fail-open vs fail-closed, backoff with jitter, circuit breakers.", minutes: 9, blocks: article("13-rate-limits-retries.md") },
        { kind: "lab", title: "Lab: Build a token-bucket rate limiter", summary: "Exact refill maths, per-client buckets and Retry-After.", lab: "sd1-token-bucket", minutes: 25 },
        { kind: "article", title: "Observability and safe deploys", summary: "Golden signals, percentiles, symptom alerts, canaries and expand-contract migrations.", minutes: 9, blocks: article("14-observability-deploys.md") },
        { kind: "lab", title: "Lab: Latency detective (server-verified)", summary: "Compute p95, count SLO breaches and find the worst minute in your own logs.", lab: "sd1-latency-detective", minutes: 25 },
        practiceReliability,
        {
          kind: "quiz", title: "Quiz: Reliability and observability", minutes: 7, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A token bucket has capacity 10 and refills 2 tokens per second. A client sends 30 requests at once. About how many are allowed immediately?", options: ["2", "10", "20", "30"], correct: [1], explanation: "Capacity is the burst size: 10 now, then 2 per second." },
            { type: "single", prompt: "Four layers of services each retry failed calls 3 times (4 attempts). In the worst case, one user request causes how many calls to the bottom service?", options: ["12", "16", "81", "256"], correct: [3], explanation: "4 attempts at each of 4 layers: 4⁴ = 256. (With 2 retries per layer it would be 3⁴ = 81.) Retry at one layer only." },
            { type: "single", prompt: "What does a circuit breaker do while it's **open**?", options: ["Retries every call 3 times", "Fails calls immediately (or uses a fallback) instead of waiting on the broken dependency", "Sends all traffic to the dependency", "Restarts the dependency"], correct: [1], explanation: "Failing fast protects threads and gives the dependency room to recover; a trial call later tests whether it's back." },
            { type: "single", prompt: "Which is the best thing to **page** on?", options: ["CPU above 80% on one server", "Checkout error rate above 2% for 5 minutes", "A disk 60% full", "A deploy started"], correct: [1], explanation: "Page on user-facing symptoms; send causes to dashboards and tickets." },
            { type: "code_output", prompt: "Nearest-rank p95 of these 20 sorted latencies (ms)? Position = ⌈0.95 × 20⌉.", code: "10 12 13 15 15 18 20 21 22 25 30 31 33 40 41 45 52 60 95 400", codeLanguage: "text", accepted: ["95"], explanation: "⌈0.95 × 20⌉ = 19, and the 19th value is 95 ms." },
            { type: "single", prompt: "Which deployment limits a bad release to a small share of users and rolls back automatically on bad metrics?", options: ["Big-bang deploy", "Canary with automated analysis", "Manual FTP upload", "Rolling restart without health checks"], correct: [1], explanation: "Canaries limit the blast radius; automated analysis stops the rollout." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 10
    {
      title: "Capstone: Your First Design",
      description: "The 45-minute interview framework, a full URL shortener walkthrough, and the capstone lab.",
      items: [
        { kind: "article", title: "The design interview framework", summary: "Seven steps in 45 minutes, a reference architecture, and what gets scored.", minutes: 8, blocks: article("15-interview-framework.md") },
        { kind: "article", title: "Walkthrough: design a URL shortener", summary: "Requirements, estimates, API, IDs, caching and failure modes.", minutes: 10, blocks: article("16-design-url-shortener.md") },
        { kind: "lab", title: "Capstone lab: A URL shortener's core", summary: "Base62 codes, idempotent shortening, redirects, click counts and safe aliases.", lab: "sd1-url-shortener", minutes: 35 },
        practiceInterview,
        {
          kind: "quiz", title: "Final exam: System design foundations", summary: "15 questions across the whole course.", minutes: 15, passScore: 70, showAnswers: true, shuffle: true,
          questions: [
            { type: "single", prompt: "What's the **first** step in a system design interview?", options: ["Draw the architecture", "Clarify functional and non-functional requirements", "Choose the database", "Estimate storage"], correct: [1], explanation: "Everything else depends on what you're actually building." },
            { type: "single", prompt: "Menus are read 200× more often than they change. What's the biggest win?", options: ["Sharding", "A cache (cache-aside) in front of the database", "A message queue", "Two-phase commit"], correct: [1], explanation: "Read-heavy, rarely-changing data is the textbook case for caching." },
            { type: "single", prompt: "Which component stops sending traffic to a dead server?", options: ["DNS", "The load balancer's health checks", "The database", "The CDN"], correct: [1], explanation: "Health checks eject failed servers within seconds." },
            { type: "single", prompt: "Which pagination stays correct while new posts keep arriving?", options: ["Offset", "Cursor (keyset)", "Random", "Page numbers in the URL"], correct: [1], explanation: "A cursor asks for items after the last one seen." },
            { type: "single", prompt: "Delivery from most queues is at-least-once. What must consumers be?", options: ["Fast", "Idempotent", "Stateless", "Ordered"], correct: [1], explanation: "Duplicates will happen; processing one twice must be harmless." },
            { type: "single", prompt: "A 302 vs a 301 for a URL shortener: why 302?", options: ["It's faster", "Every click reaches the shortener, so clicks can be counted", "Browsers cache it forever", "It's more secure"], correct: [1], explanation: "Browsers cache 301s, which hides repeat clicks." },
            { type: "single", prompt: "Base62 with 7 characters gives about how many unique codes?", options: ["~62 million", "~3.5 billion", "~3.5 trillion", "~62 trillion"], correct: [2], explanation: "62⁷ ≈ 3.5 × 10¹²." },
            { type: "single", prompt: "Your app servers keep login sessions in memory. What breaks when you scale out?", options: ["Nothing", "Users are logged out when they hit a different server, or when their server dies", "The database slows down", "The CDN stops working"], correct: [1], explanation: "Keep servers stateless: sessions in Redis or signed tokens." },
            { type: "single", prompt: "Which status code goes with a rate-limited request?", options: ["403", "404", "429 with Retry-After", "503"], correct: [2], explanation: "429 Too Many Requests, telling the client when to try again." },
            { type: "single", prompt: "Async replicas: what's the trade-off?", options: ["Writes become impossible", "Reads scale, but replicas can be slightly behind (replication lag)", "Data is lost on every write", "Queries need joins across replicas"], correct: [1], explanation: "Handle it with read-your-writes where users need to see their own changes." },
            { type: "single", prompt: "What's the IDOR defence?", options: ["HTTPS", "Check that the caller owns the resource on every request", "Hide the ids in the UI", "Use POST instead of GET"], correct: [1], explanation: "Authentication alone isn't enough; check ownership server-side." },
            { type: "single", prompt: "Retries should be…", options: ["Immediate and unlimited", "Limited, with exponential backoff and jitter, and only for idempotent operations", "Done at every layer", "Avoided completely"], correct: [1], explanation: "Uncontrolled retries amplify outages." },
            { type: "single", prompt: "Big file uploads are choking the app servers. Fix?", options: ["Bigger servers", "Presigned URLs so clients upload directly to object storage", "Store files in Redis", "Compress them in the database"], correct: [1], explanation: "Your servers never touch the bytes." },
            { type: "multiple", prompt: "Which are the four golden signals? (Choose all four.)", options: ["Latency", "Traffic", "Errors", "Saturation", "Number of deploys"], correct: [0, 1, 2, 3], explanation: "Latency, traffic, errors and saturation, for every service." },
            { type: "code_output", prompt: "20M daily users × 30 requests each, peak factor 3. Peak QPS using 10⁵ seconds per day? (A number.)", code: "daily = 20_000_000 * 30\npeak = daily / 100_000 * 3\nprint(int(peak))", codeLanguage: "python", accepted: ["18000", "18,000"], explanation: "6 × 10⁸ ÷ 10⁵ = 6,000 average, × 3 = 18,000 peak." },
          ],
        },
      ],
    },
  ],
};
