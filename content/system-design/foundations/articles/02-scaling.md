Your app runs on one server. It's fast, then it gets popular, and one day the CPU sits at 100% and pages take ten seconds. You have two ways out: buy a **bigger server**, or run **more servers**.

::video[Scaling: From One Server to Many]()

## Think of it like a street-food stall

A bigger griddle lets one cook make more dosas: that's **vertical scaling** (scaling *up*). Opening more counters with more cooks is **horizontal scaling** (scaling *out*). More counters only work if someone sends each customer to the shortest line, and if any cook can serve any customer. That's a **load balancer** and **stateless servers**.

## Scale up or scale out?

| | Scale up (vertical) | Scale out (horizontal) |
| --- | --- | --- |
| What you do | Move to a bigger machine (more CPU, RAM) | Add more identical machines behind a load balancer |
| Code changes | None | Servers must be **stateless** |
| Limit | The biggest machine you can buy | Very high (add machines) |
| Failure | One machine = **single point of failure** | Lose one, the others carry on |
| Cost curve | Big machines cost disproportionately more | Roughly linear |
| Use it when | Early on; databases (for a while) | App servers, almost always |

Try both below. Push the traffic past what one machine can do, then fail a server in each mode.

::interactive[sd-scale-out]{"width":"wide","title":"Scale up or scale out","caption":"Drag the traffic up. Notice where scaling up hits a ceiling, and what a single failure does in each mode."}

## Stateless servers

Horizontal scaling only works if **any server can handle any request**. That means a server keeps nothing between requests that another server would need:

- **Sessions** go in a shared store (Redis) or in a signed token (a JWT) the client sends each time, not in server memory.
- **Uploaded files** go to object storage (S3), not the server's disk.
- **Caches** can be local, but nothing *breaks* if one is lost.

:::warning Sticky sessions are a trap
Pinning each user to one server ("sticky sessions") hides state in a server's memory. When that server dies, its users are logged out, and one server can end up with all the heavy users. Use them only when you have to (long-lived WebSocket connections), and never as a substitute for stateless design.
:::

## The words you'll use in every design

| Term | Meaning | Example |
| --- | --- | --- |
| **Latency** | How long one request takes | 120 ms to load the menu |
| **Throughput** | How many requests per second (QPS) you can handle | 10,000 QPS |
| **p50 / p99** | The latency that 50% / 99% of requests beat | p99 = 800 ms means 1 in 100 requests is slower than 800 ms |
| **Availability** | The fraction of time the system works | 99.9% |
| **SPOF** | Single point of failure: one part whose failure takes everything down | the only database |
| **SLI** | A measured indicator | % of requests that succeed in under 300 ms |
| **SLO** | Your internal target for an SLI | 99.9% per 30 days |
| **SLA** | A contract with customers, with penalties | 99.5%, or a refund |

:::tip Watch the tail, not the average
An average of 100 ms can hide a p99 of 3 s. Users who hit the slow tail are often your heaviest users, with the biggest carts and the longest histories. Always look at p95 and p99.
:::

## How much does "nines" buy?

| Availability | Downtime per year | Downtime per month |
| --- | --- | --- |
| 99% ("two nines") | 3.65 days | 7.3 hours |
| 99.9% | 8.8 hours | 43 minutes |
| 99.99% | 53 minutes | 4.3 minutes |
| 99.999% | 5 minutes | 26 seconds |

Each extra nine costs roughly ten times more effort: redundancy everywhere, automated failover, careful deploys.

## What breaks, and the standard fix

| Failure | Fix |
| --- | --- |
| A server dies | Run at least 2 of everything, across at least 2 availability zones |
| A traffic spike (a sale, a cricket final) | Autoscaling, headroom, caching, queueing writes, rate limits |
| Users logged out when a server dies | Stateless servers; sessions in Redis or signed tokens |
| A whole region goes down | Multi-region deployment, DNS failover (Course 2) |

## Say this in the interview

> "I'll keep the app servers stateless (sessions in Redis), run at least three behind a load balancer across availability zones, and size them so we can lose one at peak. The database is the harder part to scale, so let's look at that next."
