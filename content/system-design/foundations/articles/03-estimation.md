Before you draw a single box, put numbers on the problem. "50 million users" means nothing until it becomes "30,000 requests per second at peak, 15 servers and 5 TB a year". Estimation tells you which parts of the design matter.

## The method

1. **Users** → daily active users (DAU).
2. **Requests** → DAU × requests per user per day.
3. **Average QPS** → daily requests ÷ 86,400 (seconds in a day).
4. **Peak QPS** → average × a peak factor (usually **2–4×**; dinner time, evenings, sales).
5. **Servers** → peak ÷ what one server can handle, with **headroom**.
6. **Storage** → users × items per day × item size × 365 × replicas.

:::tip The 10⁵ shortcut
A day has 86,400 seconds, which is close enough to **10⁵** for mental maths: average QPS ≈ daily requests ÷ 100,000. Use the exact 86,400 when you write code; use 10⁵ at the whiteboard.
:::

## Worked example: a food delivery app

| Step | Calculation | Result |
| --- | --- | --- |
| DAU | given | 20 million |
| Requests per user per day | browse menus, track orders | 20 |
| Daily requests | 20M × 20 | 400 million |
| Average QPS | 400M ÷ 86,400 | ≈ 4,600 |
| Peak QPS (×3 at dinner) | 4,600 × 3 | ≈ 14,000 |
| Servers at 1,500 QPS each, 70% max | 14,000 ÷ (1,500 × 0.7) | ≈ 14 → provision 15+ |
| Orders per day | 3 million × 5 KB | 15 GB/day |
| Order storage per year (×3 replicas) | 15 GB × 365 × 3 | ≈ 16 TB |

Two things jump out of these numbers. Reads dominate: people browse far more than they order, so **caching menus** matters. And order data is small enough for a well-tuned relational database for years. That's a design decision you made from arithmetic.

## Why headroom?

Never plan to run servers at 100%:

- **Latency explodes near 100%.** Requests start queueing, and p99 shoots up long before the CPU is maxed.
- **You must survive losing a server.** If 10 servers each run at 95%, losing one pushes the other nine past 100%.
- **Traffic forecasts are wrong.** A celebrity tweet doesn't send a warning.

A common target is **≤ 60–70% at peak**, plus enough servers to lose one (N + 1), or a whole availability zone (N + 1 zone).

## Numbers worth remembering

| Fact | Value |
| --- | --- |
| Seconds per day | 86,400 ≈ 10⁵ |
| Read from RAM | ~100 ns |
| Read from SSD | ~100 µs |
| Round trip inside a data centre | ~0.5 ms |
| Round trip India ↔ US | 150–250 ms |
| Redis read | ~1 ms |
| Database query (indexed) | 1–10 ms; un-indexed or complex: 10–100+ ms |
| A simple app server | 1,000–10,000 QPS |
| One Postgres/MySQL server | 5,000–20,000 simple QPS, a few hundred connections |
| 1 KB × 1 million | 1 GB |

:::warning Don't over-calculate
Interviewers want orders of magnitude, not decimals. Round boldly (86,400 → 10⁵, 4,630 → 5,000), state your assumptions out loud, and move on. Spend 2–3 minutes here, not 10.
:::

## Read/write ratio

Always ask "how many reads per write?":

| System | Typical ratio | What it implies |
| --- | --- | --- |
| News feed, menus, product pages | 100:1 or more | Cache aggressively; read replicas |
| Chat messages | ~1:1 | Write-optimised storage; partition by conversation |
| Metrics, logs, GPS pings | 1:100 (write-heavy) | Append-only storage, queues, batching |

## In the next lab

You'll write the three functions behind every estimate: QPS from users, servers with headroom and a minimum of two, and storage per year with replicas. Hidden tests use other apps' numbers, so make sure you round **up**.
