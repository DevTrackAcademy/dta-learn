System design is the skill of turning "build an app that does X" into a set of boxes that keep working when a million people use it at once: servers, load balancers, caches, databases, queues and the rules between them. This course teaches the building blocks one at a time, and each topic follows the same pattern: **a problem → the fix → the new problem that fix creates**.

::video[What System Design Is, and How This Course Works]()

## What you'll be able to do

By the end of this course you will be able to:

- **Estimate** load, storage and server counts with back-of-envelope maths.
- **Pick and justify** each component (load balancer, cache, database, queue, object storage, search) and name the trade-off you accepted.
- **Explain how systems fail** (a dead server, a slow database, a traffic spike, a retry) and the standard fix for each.
- **Run a structured design** for a classic question, such as a URL shortener, from requirements to bottlenecks.

## How the course works

Every section uses the same rhythm:

| Step | What it is | Why |
| --- | --- | --- |
| 🎬 **Video** | A short animated story at the top of the main article | Builds intuition |
| 📄 **Article** | The concept, a diagram, an options table, failure modes and an interactive animation | Depth and vocabulary |
| 🧪 **Lab** | You build the mechanism yourself: a load balancer, a cache, a rate limiter… | Turns words into understanding |
| 🎮 **Practice** | An interactive session: pick the right tool for a situation, tune a simulation | Judgement, not memorisation |
| ❓ **Quiz** | 5–6 questions on the misconceptions people actually have | Checks you're ready to move on |

Most labs are **coding labs in Python**. You never parse input or write boilerplate; the starter code does that. You write the 10–30 lines that *are* the idea (for example, how a token bucket refills), and hidden tests check the edge cases on our servers.

:::tip No Python yet?
You only need the basics: functions, `if`, loops, lists and dictionaries. Every lab has hints that go from a nudge to almost the answer.
:::

## The building blocks

```text
            ┌──────────┐
 users ───► │   DNS    │  name → IP
            └────┬─────┘
                 ▼
            ┌──────────┐      static files
            │   CDN    │ ◄──── (images, JS)
            └────┬─────┘
                 ▼
          ┌──────────────┐
          │ load balancer│  spreads traffic, skips dead servers
          └──────┬───────┘
        ┌────────┼────────┐
        ▼        ▼        ▼
     ┌─────┐  ┌─────┐  ┌─────┐   stateless app servers
     │ app │  │ app │  │ app │
     └──┬──┘  └──┬──┘  └──┬──┘
        └───┬────┴────┬───┘
            ▼         ▼
       ┌────────┐ ┌────────┐       ┌───────┐   ┌─────────┐
       │ cache  │ │database│ ────► │ queue │──►│ workers │
       └────────┘ └────────┘       └───────┘   └─────────┘
```

Each section adds one box to this picture, and explains why it's there and what it costs.

## What you should already know

- Basic web development: what an HTTP request is, what a backend does, and what a SQL table is.
- Enough Python to read and change a small function.

That's all. If you can build a simple CRUD app, you're ready.

## Two habits to build from day one

1. **Ask "what happens when this fails?"** for every box you draw. Servers die, networks drop packets, and users press the button twice.
2. **Put numbers on things.** "A cache will help" is an opinion. "A 95% hit rate cuts database reads 20×" is a design decision.

:::info There's a second course
This course takes you from beginner to intermediate. **System Design: Intermediate to Senior** continues with consensus, sagas, streams, sharding at scale, resilience engineering and senior-level interview practice.
:::
