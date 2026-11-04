Two forces threaten a healthy system from outside: **too much traffic** (bots, bugs, spikes) and **failing dependencies** (a slow payment provider, a database blip). Rate limits protect you from the first; timeouts, retries and circuit breakers from the second.

::video[Resilience Basics: Rate Limits, Timeouts and Retries]()

## Think of it like the fuse box at home

A **rate limiter** caps how much power one appliance may draw. A **circuit breaker** trips to isolate a fault, then tries again later.

## Rate limiting

A rate limiter allows each client (user, IP or API key) a certain number of requests over time, and answers the rest with **429 Too Many Requests** and a `Retry-After` header.

| Algorithm | How it works | Character |
| --- | --- | --- |
| **Token bucket** | Tokens refill at a steady rate up to a capacity; each request spends one | Allows short **bursts**; used by AWS and Stripe |
| **Leaky bucket** | Requests queue and leave at a constant rate | Perfectly smooth output |
| **Fixed window** | Count per minute; reset on the minute | Simple; a double burst at the boundary is possible |
| **Sliding window** | Count over the last 60 s, continuously | Fairer; slightly more memory |

Play with a token bucket: send a burst, then start a scraper.

::interactive[sd-token-bucket]{"width":"wide","title":"Token bucket","caption":"Capacity sets the burst size; the refill rate sets the long-run limit."}

In production the counters live in **Redis**, so every API server sees the same numbers, and the check-and-decrement runs atomically (a Lua script). Decide in advance what happens if Redis is down: **fail open** (allow traffic, which risks overload) or **fail closed** (reject, which causes an outage). Most public APIs fail open.

## Timeouts

Every network call needs a timeout. Without one, a hung dependency holds your thread forever, and when every thread is waiting, your service stops too, even for requests that never touch the broken dependency.

:::tip Set timeouts from the data
Base each timeout on the dependency's p99 latency plus a margin (a 300 ms timeout for a call whose p99 is 120 ms), not a round number like 30 s.
:::

## Retries, done safely

Retries hide transient failures, but naive retries make outages worse:

1. **Only retry idempotent operations**, or ones that carry an idempotency key.
2. **Back off exponentially**: wait 100, 200, 400 ms…, capped at a maximum.
3. **Add jitter**: a random wait within each step, so a thousand clients don't retry at the same instant.
4. **Limit the attempts** (2–3), and only retry at **one layer** of the stack.

:::warning Retries multiply
If four layers each try three times, one user request can become 3⁴ = **81** calls to the bottom service, exactly when it's struggling. Course 2's resilience section shows how this turns a short outage into a long one.
:::

## Circuit breakers

A **circuit breaker** wraps calls to a dependency and watches the results:

```text
CLOSED ──(too many failures)──► OPEN ──(cooldown passes)──► HALF-OPEN
   ▲                             │ calls fail fast               │ one trial call
   └────────(trial succeeds)─────┴───────────(trial fails)───────┘ back to OPEN
```

While it's open, calls fail **instantly** (or use a fallback, such as "offers unavailable") instead of waiting for timeouts. That protects your threads and gives the dependency room to recover.

## In the next lab

You'll build a token-bucket rate limiter: refill and spend tokens with exact integer maths, give every client its own bucket, and calculate `Retry-After`.

## Say this in the interview

> "Token-bucket limits per API key at the gateway, kept in Redis and failing open. Every outbound call has a timeout based on the dependency's p99, retries only for idempotent calls with exponential backoff and jitter, and a circuit breaker around the payment provider with a graceful fallback."
