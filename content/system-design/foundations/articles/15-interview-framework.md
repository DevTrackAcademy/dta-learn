A system design interview isn't a test of whether you know the "right" architecture; there isn't one. It's a test of whether you can **turn a vague problem into a reasoned design**, out loud, in 45 minutes. A simple, repeatable structure does most of the work.

## The 45-minute structure

| # | Step | Time | What you do |
| --- | --- | --- | --- |
| 1 | **Requirements** | 5 min | Functional: what must it do? Non-functional: scale, latency, availability, consistency. *Ask; don't assume.* |
| 2 | **Estimates** | 3 min | DAU → peak QPS, read/write ratio, storage per year |
| 3 | **API** | 3 min | The 3–5 most important endpoints |
| 4 | **Data model** | 5 min | Main entities, which database, the key you'll look things up by |
| 5 | **High-level design** | 10 min | Draw the boxes; walk **one request** end to end |
| 6 | **Deep dive** | 15 min | The 1–2 hardest parts; follow the interviewer's interest |
| 7 | **Bottlenecks and failures** | 4 min | What breaks at 10×? A dead cache, database or region? |

:::tip Say the plan out loud
"I'll start with requirements, do quick estimates, sketch the API and data model, then draw the high-level design and go deep on the parts you're most interested in." Interviewers relax when they can see where you're going.
:::

## Step 1 in detail: the questions to ask

- **Users and scale**: how many daily users? Global or one country?
- **Core features**: which 2–3 features matter most for this interview?
- **Read vs write**: which is heavier?
- **Latency**: what must feel instant?
- **Consistency**: can data be a little stale (a like count), or must it never be wrong (a payment)?
- **Availability**: what happens if it's down for 5 minutes?

Write the answers down as two lists, **functional** and **non-functional**. You'll point back at them to justify every choice.

## A reference architecture to start from

```text
clients → CDN → load balancer → API gateway → services → cache (Redis)
                                                  │    → database (primary + replicas)
                                                  └──► queue → workers → object storage / search index
cross-cutting: rate limits · timeouts and circuit breakers · auth · metrics, logs, traces · multi-AZ
```

Start from this shape and **remove** what the problem doesn't need. A box you can't justify is a liability.

## What interviewers score

| They look for | Looks like |
| --- | --- |
| Requirements first | You asked before you drew |
| Numbers that drive choices | "~400 writes/s, so one Postgres primary is fine" |
| A reason for every box | "Redis because menus are read 100× more than written" |
| Named trade-offs | "Async replicas, so reads can be ~1 s stale; acceptable for menus" |
| Failures found proactively | "If Redis dies we fall back to the DB; it can take the load for a while" |
| Clear communication | You check in: "Shall I go deeper on the feed or the storage?" |

## Mistakes that cost offers

- Drawing boxes before understanding the problem.
- Microservices and Kafka for a problem with 1,000 users.
- Naming tools without saying **why**.
- Leaving a single point of failure in your own diagram.
- Going silent. Think out loud, even when you're unsure.
- Spending 20 minutes on the easy part (login) and none on the hard part.

## Practise

Pick a question, set a 45-minute timer, and talk through all seven steps out loud: to a friend, a rubber duck or a recording. Then compare with a reference answer and note **one** thing to improve. The next article walks through a full answer to the most common first question: a URL shortener.
