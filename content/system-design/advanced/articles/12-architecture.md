Architecture is mostly about **people**: how many teams change the system, how independently they need to ship, and what one team's mistake can break. Pick the simplest structure that lets your teams move.

::video[Architecture: From Monolith to Microservices]()

## Think of it like a kitchen

A **monolith** is one chef doing everything: simple, fast to start, but one person is the bottleneck. **Microservices** are stations (tandoor, curry, desserts), each with its own cook and pantry, communicating by tickets. More throughput, but now you need coordination.

## The options

| Style | What it is | Buys you | Costs you |
| --- | --- | --- | --- |
| **Monolith** | One deployable, one database | Simplicity, easy refactors, local transactions | Teams collide; one bad deploy breaks everything |
| **Modular monolith** | One deployable with strict internal modules and boundaries | Most of the monolith's simplicity, with clean seams for later | Discipline to keep boundaries |
| **Microservices** | Independently deployable services, each **owning its data** | Team autonomy, independent scaling, fault isolation | Network calls, distributed data, operations, observability |
| **Serverless** | Functions run per event; no servers to manage | Zero ops at low scale; scale to zero | Cold starts, execution limits, vendor lock-in, costly at high steady load |
| **Event-driven** | Services react to events instead of calling each other | Loose coupling, easy to add consumers | Harder to trace and reason about; eventual consistency |

:::tip The default
Start with a **modular monolith**. Split out a service when there's a concrete reason: a team needs to deploy independently, a component has very different scaling needs, or isolating a failure is worth the network hop.
:::

## Microservices done right

- **Split by business capability** (orders, payments, catalogue, dispatch), not by technical layer ("the database service").
- **Each service owns its data.** No other service reads its tables; they use its API or its events.
- **Prefer async events** for things that don't need an immediate answer; **sync calls** (gRPC/REST) only on the critical path, always with timeouts and fallbacks.
- **Version APIs and events**; never break consumers.
- **Platform basics first**: CI/CD, service discovery, distributed tracing, centralised logs, and a service template.

## Smells

| Smell | What it looks like | Fix |
| --- | --- | --- |
| **Distributed monolith** | Services must deploy together; shared libraries with business logic; chains of sync calls | Re-draw boundaries by capability; async events; contracts |
| **Shared database** | Five services write the same tables | Database per service; integrate through APIs and events |
| **Chatty calls** | One page load = 40 service calls | Backend-for-frontend aggregation; denormalised read models |
| **Cascading failure** | A slow recommendations service takes down checkout | Timeouts, circuit breakers, bulkheads, fallbacks (next section) |

## Patterns you'll name in interviews

- **API gateway**: one entry point for auth, rate limits and routing.
- **Backend-for-frontend (BFF)**: one API per client type (mobile, web, partner), aggregating downstream calls.
- **Service mesh** (Istio, Linkerd): sidecar proxies add mTLS, retries, timeouts and telemetry without code changes. Powerful, with real operational cost.
- **Strangler fig**: migrate a monolith piece by piece. Route one capability at a time to the new service behind the same front door, until the old code can be deleted.

```text
           ┌────────────► new orders service   (strangled out first)
 gateway ──┤
           └────────────► monolith (everything else, shrinking)
```

## In the next lab

You'll event-source a wallet: validate commands against state rebuilt from events, add snapshots so rebuilds stay fast, and keep a CQRS read model for the "top wallets" screen.

## Say this in the interview

> "For a team of ten, a modular monolith with clear module boundaries and one Postgres. As teams grow, I'd strangle out payments and dispatch first: they have different scaling and reliability needs. Each service owns its data, publishes events through an outbox, and is called synchronously only on the critical path, with timeouts and fallbacks."
