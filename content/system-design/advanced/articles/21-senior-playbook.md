The 45-minute structure from the Foundations course still applies. At senior level the bar moves: **you** drive the conversation, you choose the deep dives, and every decision comes with numbers, a trade-off and a failure mode.

## The structure, with senior expectations

| Step | Time | Senior signal |
| --- | --- | --- |
| Requirements | 5 min | You separate the **core** use case from nice-to-haves, and ask about consistency and latency **per feature** |
| Estimates | 3 min | Numbers that **change the design** ("40k GPS updates/s, so not in Postgres") |
| API | 3 min | Idempotency keys, pagination, versioning, and push vs pull named without prompting |
| Data model | 5 min | Storage chosen per access pattern; partition/shard key with a reason; hot-key awareness |
| High-level | 10 min | One request walked end to end; sync vs async boundaries explicit |
| Deep dives | 15 min | **You propose** the 1–2 hardest parts, with alternatives compared |
| Failures | 4 min | Region loss, a cache cold start, retries, a poison message, a bad deploy, all answered with specific mitigations |

## Choosing the deep dive

Pick the part where the design is **most likely to fail or most specific to this problem**:

| Problem | The deep dive interviewers expect |
| --- | --- |
| News feed | Fan-out on write vs read; the celebrity hybrid; ranking |
| Chat | Connection servers, message ordering, offline delivery, read receipts |
| Ride hailing / delivery | Geo-indexing live locations; matching; surge |
| Ticket booking | Seat holds, double-booking prevention, flash-sale admission |
| Payments | Idempotency, sagas, ledger, reconciliation, webhooks |
| Rate limiter | Atomic counters in Redis, algorithm choice, behaviour when Redis is down |
| Google Docs | OT vs CRDTs; presence; version history |

Say it explicitly: *"The hardest parts here are X and Y. I'd like to go deep on X first. Does that work for you?"*

## Talking about trade-offs

Use a simple shape: **option A vs option B → what each costs → what I choose for these requirements → when I'd switch.**

> "Fan-out on write gives 5 ms feed reads but costs a write per follower. Fan-out on read is cheap to write but needs 300 lookups per read. With a 100:1 read ratio I'll push for normal accounts and pull for accounts above 100k followers. If most users follow celebrities, I'd revisit that threshold."

## What raises the score

- **Numbers drive decisions**, and you recompute when assumptions change.
- **Failure modes are volunteered**, not extracted.
- **Simplicity**: you resist adding Kafka until a requirement needs it, and say so.
- **Operational awareness**: deploys, migrations, observability, on-call.
- **Evolution**: what you'd build for launch, and what changes at 10× and 100×.

## What lowers it

- Buzzword architecture with no requirement behind each box.
- Ignoring the consistency needs of money and inventory.
- Retries and caches without their failure modes.
- Not managing time: no deep dive, or no failure discussion.
- Not listening: missing the hints the interviewer drops.

## Practise like this

1. Pick one of the 15 classic questions (two articles from now).
2. 45-minute timer, out loud, on a whiteboard or paper.
3. Compare against the "hard part" list. Did you get there, and in time?
4. Redo the weakest step the next day.

The next article is a complete worked example: one food-delivery order traced through every idea in this course.
