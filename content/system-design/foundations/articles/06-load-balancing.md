Once you have more than one server, something has to decide which server gets each request, and it must stop sending traffic to a server that has died. That's the **load balancer** (LB).

::video[Load Balancing: Sharing the Work]()

## Think of it like a bank guard

A guard at the door sends each customer to the shortest queue and skips counters whose clerk is on a break. Customers never need to know how many counters there are.

## What a load balancer does

```text
                 ┌───────────────┐
 clients ──────► │ load balancer │  ── health check every 5 s ──┐
                 └──────┬────────┘                              │
           ┌────────────┼────────────┐                          │
           ▼            ▼            ▼                          │
        ┌─────┐      ┌─────┐      ┌─────┐                       │
        │ s1  │      │ s2  │      │ s3 ✗│ ◄── failed 2 checks: ─┘
        └─────┘      └─────┘      └─────┘     ejected
```

1. **Spreads** requests over servers with an algorithm.
2. **Health-checks** each server (`GET /health` every few seconds) and ejects one after 2–3 failures.
3. **Terminates TLS** (at L7), so app servers deal with plain HTTP.
4. **Drains** a server before a deploy: no new requests, but in-flight ones finish (≈30 s).

## Layer 4 or layer 7?

| | L4 (transport) | L7 (application) |
| --- | --- | --- |
| Sees | IP addresses and ports | HTTP paths, headers, cookies |
| Can route by | Connection | URL (`/api/*` vs `/static/*`), header, user |
| Speed | Very fast, cheap | A bit more work per request |
| Use for | TCP services, databases, WebSockets, games | Web APIs, A/B tests, path-based routing |
| Examples | AWS NLB, HAProxy (TCP mode) | AWS ALB, Nginx, Envoy, Kubernetes Ingress |

## Algorithms

| Algorithm | How it picks | Best when |
| --- | --- | --- |
| **Round robin** | Each server in turn | Requests cost about the same |
| **Weighted round robin** | In turn, bigger servers more often | Servers differ in size |
| **Least connections** | The server with the fewest open requests | Request durations vary a lot |
| **IP hash / sticky** | The same client always goes to the same server | WebSockets; otherwise avoid |
| **Consistent hashing** | The same *key* always goes to the same server | Caches and shards (Course 2) |

Try it: some requests are slow, then a server crashes. Compare the algorithms, with health checks on and off.

::interactive[sd-load-balancer]{"width":"wide","title":"Load balancer simulator","caption":"Try least connections WITHOUT health checks after the crash. Why does it make things worse?"}

:::warning Least connections loves a dead server
A crashed server answers instantly with an error, so it always has the fewest open connections. Without health checks, least connections sends it almost **all** the traffic. Smart algorithms need health checks.
:::

## What breaks, and the fix

| Failure | Fix |
| --- | --- |
| A dead server still gets traffic | Active health checks (eject after 2–3 failures) plus passive checks (eject on high error rates) |
| The load balancer itself dies | An active-passive pair with a floating IP, or a managed multi-zone LB (ALB, Cloud LB) |
| A deploy kills in-flight requests | Connection draining (~30 s) before stopping a server |
| A new server is flooded while its caches are cold | Slow start: ramp up its weight gradually |
| Sticky sessions overload one server | Move sessions to Redis; stop pinning users |

## In the next lab

You'll write a load balancer's decision logic: round robin, skipping servers that fail health checks (returning 503 when none are left), and least connections.

## Say this in the interview

> "An L7 load balancer across three availability zones, least-connections because our request times vary, health checks every 5 seconds with ejection after two failures, and 30-second connection draining for deploys. The load balancer is managed and multi-zone, so it isn't a single point of failure."
