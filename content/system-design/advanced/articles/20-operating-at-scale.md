At scale, "is it up?" isn't a yes/no question. Some users are always seeing errors somewhere. Operating well means deciding **how much unreliability is acceptable**, alerting only when that line is threatened, and shipping changes in ways that can't hurt many users.

::video[Operating at Scale: SLOs, Burn Rates and Canaries]()

## SLIs and SLOs that mean something

An **SLI** should measure what users experience, as **good events ÷ valid events**:

| Journey | SLI | SLO |
| --- | --- | --- |
| Place order | % of `POST /orders` that succeed in < 1 s | 99.9% over 30 days |
| Track order | % of tracking updates delivered within 10 s | 99.5% |
| Browse menus | % of menu loads in < 300 ms | 99% |

Measure as close to the user as you can (load balancer logs, or real-user monitoring), not CPU graphs.

## Burn-rate alerting

The **burn rate** is how fast you're spending the error budget: `error rate ÷ (1 − SLO)`. A burn rate of 1 uses exactly the budget by the end of the window; 14.4 burns a 30-day budget in about 2 days.

Single-threshold alerts are either noisy (page on every blip) or slow (notice hours later). The **multi-window, multi-burn-rate** policy fixes both:

| Severity | Condition | Meaning |
| --- | --- | --- |
| **Page** | burn > 14.4 over **1 h** AND over **5 min** | 2% of the monthly budget gone in an hour, and still happening |
| **Page** | burn > 6 over **6 h** AND over **30 min** | 5% gone in 6 hours |
| **Ticket** | burn > 1 over **3 days** AND over **6 h** | A slow leak |

The long window says "this is significant"; the short window says "it's still happening", so the alert resolves quickly once you've fixed it.

## Tracing and debugging at scale

- **OpenTelemetry** everywhere; propagate trace context through HTTP, gRPC **and** message headers (Kafka), so async hops stay connected.
- **Sample** intelligently: keep all errors and slow traces, and a small share of normal ones (tail-based sampling).
- **Exemplars** link a latency spike on a graph straight to example traces.
- Structured logs (JSON) with the trace id on every line.

## Progressive delivery

::interactive[sd-canary]{"width":"wide","props":{"strategy":"canary","bad":true,"auto":false},"title":"Canary deploys","caption":"Without automatic analysis, a canary still reaches everyone. Turn on auto-rollback and compare."}

Automated canary analysis compares the canary with a **baseline** running the old version at the same time (not with yesterday, because traffic patterns differ):

1. Enough traffic to judge? If not, **wait**.
2. Error rate clearly worse (e.g. > 2× baseline + a small absolute margin)? **Roll back.**
3. Latency (p99) clearly worse (e.g. > 1.2× baseline)? **Roll back.**
4. Otherwise **promote** to the next stage.

Tools: Argo Rollouts, Flagger, Spinnaker/Kayenta. Combine with **feature flags** to decouple deploy from release, and **error budgets** to decide how much risk this week can take.

## Safe schema changes

- **Expand → migrate → contract** across separate releases (old and new code must both work at every step).
- Online migration tools for big tables (`gh-ost`, `pg_repack`, or built-in online DDL); never take a long table lock at peak.
- Backfills run in small batches with throttling, idempotently, so they can resume.

## Incidents

Clear roles (incident commander, communications, operations), a status page, **mitigate first** (roll back, fail over, shed load), then a **blameless postmortem** with tracked action items. Measure time to detect and time to mitigate.

## In the next lab

You'll compute burn rates over sliding windows, implement the page/ticket policy, and write the automated promote-or-rollback decision for a canary.
