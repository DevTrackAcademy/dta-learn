"We're 99.99% available" is a claim you can check with arithmetic. The arithmetic also shows where to spend money: which redundancy buys the most nines, and how much risk you can take each month.

## Series: every dependency multiplies

A request that needs the load balancer **and** the app **and** the database succeeds only if all three are up:

```text
A(path) = A(lb) × A(app) × A(db)
        = 0.9999 × 0.999 × 0.9995 ≈ 0.9984   →  ~14 hours down per year
```

The whole is **always worse than its weakest part**. A request path through 10 services at 99.9% each is only ~99.0% available: 3.6 days a year.

:::warning Every synchronous dependency is a tax
This is the hidden cost of chatty microservices: each call on the critical path multiplies in another availability factor. Move non-essential calls off the path (async, cached, or with a fallback).
:::

## Parallel: redundancy divides the failures

A tier of `n` independent replicas is down only if **all** of them are down:

```text
A(tier) = 1 − (1 − a)ⁿ
three app servers at 99.9%:  1 − 0.001³ = 99.9999999%
two DB replicas at 99.95%:   1 − 0.0005² = 99.999975%
```

| Path | Availability | Downtime / year |
| --- | --- | --- |
| LB 99.99% → app 99.9% → DB 99.95% | 99.84% | ~14 h |
| LB 99.99% → **3×** app → **2×** DB | ~99.99% | ~53 min |

Now the single load balancer dominates. That's why managed load balancers are multi-zone.

:::info "Independent" is doing a lot of work
Replicas in the same rack, zone, or running the same buggy release fail *together*. Real redundancy means different zones, staggered deploys, and sometimes different providers.
:::

## SLOs and error budgets

An **SLO** of 99.9% over 30 days allows 0.1% of bad minutes: `0.001 × 30 × 24 × 60 = 43.2 minutes`. That's your **error budget**:

- **Budget left?** Ship features, run experiments, do risky migrations.
- **Budget spent?** Freeze risky releases and spend the time on reliability.

| SLO | 30-day budget | 1-year budget |
| --- | --- | --- |
| 99% | 7.2 h | 3.65 days |
| 99.5% | 3.6 h | 1.8 days |
| 99.9% | 43 min | 8.8 h |
| 99.95% | 22 min | 4.4 h |
| 99.99% | 4.3 min | 53 min |

Error budgets turn "reliability vs speed" from an argument into a number both product and engineering agreed on.

## Going from three nines to four

- **Remove single points of failure**: multi-zone everything, including the load balancer, cache and database failover.
- **Automate recovery**: 4 minutes a month leaves no time for a human to wake up and log in.
- **Shrink blast radius**: canaries, cell-based architecture, feature flags.
- **Take dependencies off the critical path**: async work, fallbacks, cached defaults.
- **Practise**: game days and chaos tests, because untested failover doesn't work.

## In the next lab

You'll calculate the availability of real request paths (series and parallel), downtime per year, and error budgets for different SLOs and windows.
