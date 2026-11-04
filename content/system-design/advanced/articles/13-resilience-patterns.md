Most large outages aren't caused by one failure. They're caused by the system's **reaction** to a failure: retries that multiply, queues that never drain, a slow dependency that eats every thread. Resilience engineering is about making those reactions safe.

::video[Resilience Engineering: Stopping Failures from Spreading]()

## Retry storms and metastable failure

A database goes down for 10 seconds. Every layer above it retries, the load on the database multiplies, and when it comes back it's immediately overloaded again. Failures cause retries, retries cause failures. The system is stuck in a bad state even though the original problem is gone. That's a **metastable failure**.

::interactive[sd-retry-storm]{"width":"wide","title":"Retry storm","caption":"With 3 layers retrying twice, the DB never recovers. Find three different single changes that fix it."}

| Defence | How it helps |
| --- | --- |
| **Retry at one layer only** | Stops the multiplication: (r+1)ᴸ becomes r+1 |
| **Exponential backoff + jitter** | Spreads retries out, so they don't arrive in synchronised waves |
| **Retry budget** | Retries capped at ~10% of normal traffic per client, so they can't multiply load |
| **Circuit breaker** | Stops calling a failing dependency, giving it room to recover |
| **Load shedding** | Reject excess work early (fast 503s) to keep serving what you can |

## Timeouts, set properly

- Every network call has a timeout, based on the dependency's **p99 + margin**.
- **Deadlines propagate**: if the user's request has 800 ms left, a downstream call shouldn't wait 2 s. Pass the remaining budget along (gRPC deadlines do this).
- Total retry time must fit inside the caller's timeout.

## Circuit breakers

```text
CLOSED  ── failure rate ≥ 50% over the last 20 calls (min 10) ──►  OPEN
OPEN    ── after 30 s cooldown ──────────────────────────────────►  HALF-OPEN
HALF-OPEN ── trial call succeeds ──► CLOSED (fresh window)
          ── trial call fails ─────► OPEN (cooldown restarts)
```

While open: fail fast and use a **fallback**: cached data, a default ("no offers right now"), or graceful degradation. Libraries: Resilience4j (Java), Polly (.NET), opossum (Node), or a service mesh.

## Bulkheads

Ships have watertight compartments so one leak doesn't sink the ship. Give each dependency its **own** connection pool or thread pool:

```text
checkout service: [payment pool: 50] [offers pool: 10] [recommendations pool: 5]
recommendations hangs → its 5 threads are stuck → payments still have all 50 ✓
```

Bulkheads also apply to whole deployments: separate clusters for critical and non-critical traffic, or **cells** (independent copies of the stack, each serving a slice of users).

## Load shedding and back-pressure

When demand exceeds capacity, choose **what** to drop rather than letting everything slow down:

- Shed **low-priority** work first (recommendations, analytics), protecting the core (checkout, order tracking).
- Reject early, at the edge, with `503` + `Retry-After`, before the request consumes resources.
- Bound every queue. An unbounded queue is just a slow outage with extra memory use.

## Rate limiting at scale

In a distributed rate limiter, counters live in Redis with atomic Lua scripts; sliding-window counters are fair, and token buckets allow bursts. Decide **fail-open vs fail-closed** when Redis is unreachable, and consider a local in-memory limiter as a backstop.

## In the next lab

You'll build a circuit breaker with a sliding window, min-calls and half-open trials, then compute capped exponential backoff with full jitter.

## Say this in the interview

> "Retries only at the edge, with exponential backoff, full jitter and a 10% retry budget. Breakers around every external dependency with fallbacks. Separate connection pools per dependency (bulkheads), deadline propagation, and load shedding that drops recommendations before checkout."
