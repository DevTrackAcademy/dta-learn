You can't fix what you can't see. **Observability** is how you find out that something is wrong, where, and why, ideally before users tell you. **Safe deployment** stops your own changes from being the cause.

::video[Observability and Safe Deploys]()

## Think of it like a car dashboard

**Metrics** are the gauges (speed, fuel). **Logs** are the trip diary. **Traces** are the GPS route through every stop. **Alerts** are the warning lights.

## The three signals

| Signal | What it is | Answers | Tools |
| --- | --- | --- | --- |
| **Metrics** | Numbers over time: request rate, error %, p99 latency, CPU | "Is something wrong? Since when?" | Prometheus, CloudWatch, Datadog |
| **Logs** | Timestamped events with details | "What exactly happened to this request?" | Loki, ELK, CloudWatch Logs |
| **Traces** | One request's path through every service, with timings | "*Which hop* is slow?" | OpenTelemetry, Jaeger, Tempo |

A **trace ID** generated at the edge and passed along in a header ties them together: from a spike on a graph, to the slow traces, to their logs.

```text
services ──► OpenTelemetry collector ──► Prometheus (metrics)
                                     ──► Loki (logs)            ──► Grafana dashboards
                                     ──► Tempo/Jaeger (traces)  ──► PagerDuty alerts
```

## What to measure

- **The four golden signals** for every service: **latency** (p50/p95/p99), **traffic** (requests/s), **errors** (% failing), **saturation** (how full: CPU, memory, queue depth, connections).
- **Business KPIs**: orders per minute, by city. Often the first sign of trouble: a payment bug can look healthy on CPU graphs while orders drop to zero.

:::tip Alert on symptoms, not causes
Page a human when **users are hurting** (error rate above 1%, p99 above 500 ms, orders/min down 30%), not when a CPU hits 80%. Cause-based alerts wake people for things that don't matter, and soon everyone ignores the pager (**alert fatigue**).
:::

## Percentiles from logs

A **p95** of 400 ms means 95% of requests finished in 400 ms or less. To compute it by hand, sort the latencies and take the value at position ⌈0.95 × n⌉. You'll do exactly that in this section's lab, from raw request logs, in a Linux terminal.

## Deploying without breaking things

Most outages start with a change. Deployment strategies limit how many users one bad change can reach:

| Strategy | How | Rollback | Cost |
| --- | --- | --- | --- |
| **Rolling** | Replace servers a few at a time (the Kubernetes default) | Roll forward or back gradually | Low |
| **Blue-green** | Run the new version alongside the old, then switch all traffic | **Instant**: switch back | Double capacity during the switch |
| **Canary** | 1% → 10% → 50% → 100%, comparing metrics at each step | Stop and roll back at a small % | Needs good metrics and automation |
| **Feature flags** | Ship code switched off; turn it on for some users | Flip the flag | Flag clean-up discipline |

Ship a buggy release both ways below, with and without automatic rollback.

::interactive[sd-canary]{"width":"wide","props":{"strategy":"canary","bad":true,"auto":true},"title":"Canary deploys","caption":"Compare \"all at once\" with a canary and auto-rollback: how many users hit the bug?"}

### Database changes: expand, then contract

Renaming a column in one step breaks the old code that's still running mid-deploy. Instead:

1. **Expand**: add the new column; write to both.
2. **Migrate**: backfill the old rows.
3. **Switch** reads to the new column.
4. **Contract**: remove the old column, in a later release.

## In the next lab

Three request logs were generated just for you. In a real Linux terminal you'll compute a p95, count requests that breached a latency target, and find the worst minute of an incident, using `awk`, `sort` and `uniq`. Answers are checked on the server.

## Say this in the interview

> "Golden-signal dashboards per service, orders-per-minute by city as the key business metric, and alerts on user-facing symptoms only. OpenTelemetry tracing with a propagated trace ID. Every release goes out as a canary with automatic rollback on error-rate or latency regressions, and schema changes use expand-and-contract."
