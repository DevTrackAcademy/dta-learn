# Concept Lab — Course Structure

> Source: https://system-one-kappa.vercel.app/ · Captured 4 Nov 2026
> Full notes for every module: see `concept-lab-learning-material.md`.

## 1. What the course is

Concept Lab is a self-paced **system design** course built around one idea: every episode shows **a problem → the fix → the new problem that fix creates**. It combines three kinds of material:

| Component | Where | Format | Role in learning |
|---|---|---|---|
| **Episodes (videos)** | `/` (Overview) | Animated 3D/2D scene-by-scene explainers with narration and transcript | Build intuition |
| **Field manual** | `/manual` | 12 long-form topic pages + interview playbook | Depth, diagrams, numbers, interview questions |
| **Case study** | `/case-study` | One food-delivery order traced through all 12 topics | See every idea combined in one product |

The site's metadata advertises **25 animated explainers**; the overview tracks **12 core episodes**, with an extra **"Additional topics"** section in the sidebar (the remaining explainers).

## 2. Site map

```
Concept Lab
├── MAIN MENU
│   ├── Overview         (dashboard: current episode, progress, activity, all episodes)
│   └── Glossary
├── EPISODES             (12 core episodes, starting with "Scaling")
├── ADDITIONAL TOPICS    (extra explainers beyond the core 12)
├── EXPLORE
│   ├── Videos           → /
│   ├── Field manual     → /manual   (#t1 … #t12, #playbook)
│   └── Case study       → /case-study (#journey, #c1 … #c12)
└── MODE                 Light / Dark
```

## 3. Recommended study path (from the site)

1. **Watch the episodes** — one short story per topic builds intuition.
2. **Read the manual** — one topic a day; redraw each diagram from memory.
3. **Trace the case study** — watch all twelve ideas combine in one product.
4. **Practise out loud** — pick a classic question and run a 45-minute timer.

## 4. Modules

Each module maps one-to-one across the three components (episode ↔ manual topic ↔ case-study chapter).

| # | Module | Core ideas | Manual anchor | Case-study chapter |
|---|---|---|---|---|
| 01 | Scalability & core trade-offs | Vertical vs horizontal, stateless, SLI/SLO/SLA, CAP/PACELC, estimation | `#t1` | `#c1` Scale |
| 02 | Networking & APIs | DNS→CDN→gateway path, REST/GraphQL/gRPC/WebSocket/SSE/webhooks, idempotency | `#t2` | `#c2` APIs & network |
| 03 | Load balancing | L4 vs L7, algorithms, health checks, draining, consistent hashing | `#t3` | `#c3` Load balancing |
| 04 | Caching & CDNs | Cache layers, write strategies, stampede, hot keys, sizing | `#t4` | `#c4` Caching |
| 05 | Databases | SQL vs NoSQL, indexes, replication, sharding, isolation | `#t5` | `#c5` Databases |
| 06 | Consistency & distributed systems | Consistency levels, quorum, Raft, sagas, outbox, locks, CRDTs | `#t6` | `#c6` Consistency |
| 07 | Queues & streams | Queue vs log vs pub/sub, delivery guarantees, DLQ, back-pressure | `#t7` | `#c7` Queues |
| 08 | Architecture | Monolith → microservices, serverless, event-driven, CQRS, event sourcing | `#t8` | `#c8` Architecture |
| 09 | Resilience | Rate limiting, circuit breakers, backoff+jitter, bulkheads, DR (RPO/RTO) | `#t9` | `#c9` Resilience |
| 10 | Storage & search | Object storage, presigned URLs, inverted index, Bloom/HLL/geohash/H3 | `#t10` | `#c10` Storage & geo |
| 11 | Security | AuthN vs AuthZ, sessions vs JWT, OAuth/OIDC, encryption, common attacks | `#t11` | `#c11` Security |
| 12 | Observability & deployment | Metrics/logs/traces, golden signals, SLOs & error budgets, canary/blue-green | `#t12` | `#c12` Observability |
| — | Interview playbook | 45-min framework, reference architecture, 15 classic questions, scoring, mistakes | `#playbook` | — |

### Consistent lesson template (manual)
Every module page is organised the same way:
1. **Think of it like…** — an everyday analogy
2. **Diagram** — the core architecture picture
3. **Options / "which one, when"** — comparison table
4. **Tools & frameworks** — real products by category
5. **What breaks, and how we prevent it** — failure modes → mitigations
6. **Interview depth** — questions at Beginner / Intermediate / Senior
7. **"Say this in the interview"** — one-line takeaway

### Case-study chapter template
Problem → design decisions → technologies (with alternatives) → a concrete failure drill → takeaway.

## 5. Suggested schedule (built from the site's study path)

| Week | Days 1–5 | Weekend |
|---|---|---|
| 1 | Episodes 01–05 + manual topics 01–05 (one per day) | Case-study chapters 1–5; redraw diagrams 1–5 |
| 2 | Episodes 06–10 + manual topics 06–10 | Case-study chapters 6–10; redraw diagrams 6–10 |
| 3 | Episodes 11–12, manual 11–12, interview playbook | Full case-study read-through; first mock (URL shortener) |
| 4+ | One classic question per day, 45-min timer, aloud | Review weakest module |

## 6. Progress tracking on the site
- Per-episode progress bar and "Start watching" button for the current episode.
- Counters: episodes finished, episodes to go (12 total), scenes in the current episode.
- An activity ring that fills as episodes are completed.
- Progress appears to be stored locally in the browser (no sign-in on the site).

## 7. Prerequisites & outcomes
**Assumed background:** basic web development (HTTP, a backend framework, a SQL database).
**By the end you should be able to:**
- Estimate load, storage and server counts with back-of-envelope maths.
- Pick and justify components (LB, cache, DB, queue, storage, search) with trade-offs.
- Explain how systems fail and the standard mitigations.
- Run a structured 45-minute system design interview on the 15 classic questions.
