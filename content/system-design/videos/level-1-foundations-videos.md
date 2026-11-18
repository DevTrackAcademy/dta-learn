# Video briefs: System Design Foundations (Level 1)

One brief per video, in course order. Paste each block into the explainer pipeline field of the same name.

- **Article** is a focused source text for that video only, cut down from the full lesson article so the script stays on topic. The full article is linked for reference.
- **Key points** are what the video must teach, in teaching order.
- **Already known** is what the viewer has learned in earlier lessons and doesn't need explained again (a one-line reminder is fine).
- **Out of scope** is what the script must not explain, usually because another video or article covers it.
- **Glossary** terms are the exact words the video should use.

Shared rules for every video:

- The running example is a **food-delivery app** in India (menus, orders, riders, ₹ prices). Use it wherever the article does, so both courses feel like one story.
- Use the same numbers as the article (for example: a 95% hit rate means 20× fewer database reads). Don't invent new statistics.
- Each video follows the course's arc: **a problem → the fix → the next problem that fix creates**, and ends by handing off to the article and lab.
- The video title must match the `::video[...]` line in the article exactly.

---

## V1. What System Design Is, and How This Course Works

- **Title (exact):** What System Design Is, and How This Course Works
- **Full article:** [foundations/articles/01-welcome.md](../foundations/articles/01-welcome.md)
- **Target length:** 3–4 minutes
- **Arc:** a weekend app goes viral and falls over → system design is boxes, rules and numbers → every fix creates a new problem, which is how this course is built

### Article

You build a food-ordering app over a weekend. It runs on one server with one database, and it works perfectly for your friends. Then a food blogger shares it, and ten thousand people open it at dinner time. Pages take ten seconds to load, and then the server stops answering. Nothing in your code was wrong. What was missing was a design for many users at once.

System design is the skill of turning "build an app that does X" into a set of boxes that keep working when a million people use it at the same time. The boxes come from a small set of building blocks. Some get the request to you: DNS turns a name into an address, and a CDN serves images and scripts from places close to the user. Some share the work: a load balancer spreads requests across several identical app servers and skips any that have died. Some remember data: a cache keeps popular data in fast memory, and a database holds the truth. And some do work later: a queue holds jobs until background workers pick them up.

Each block fixes one problem, and each one creates a new problem of its own. Adding more servers fixes overload, but now a user's login might live on a server that just died. That is the pattern of the whole course: a problem, the fix, and the new problem the fix creates.

Every section follows the same rhythm. A short video introduces the problem. An article explains the concept with a diagram, a table of options, the ways it fails, and an interactive animation you can play with. In a lab you build the mechanism yourself: usually 10–30 lines of Python, while the starter code handles the boilerplate and hidden tests on the server check the edge cases. A practice session asks you to make judgement calls, such as picking the right tool or tuning a simulation. A quiz of 5–6 questions checks the misconceptions people actually have.

Two habits matter from the first day. First, for every box you draw, ask "what happens when this fails?" Servers die, networks drop messages, and users press the button twice. Second, put numbers on things. "A cache will help" is an opinion. "A 95% hit rate cuts database reads 20 times" is a design decision.

By the end of the course you'll be able to estimate load and server counts, pick and justify each building block, explain how systems fail and the standard fix for each failure, and walk through a complete design of a URL shortener. A second course, System Design: Intermediate to Senior, continues with what happens between the boxes.

### Key points

1. Open with the viral weekend app that falls over: the code was fine, but it had no design for many users at once.
2. Define system design: turning a feature request into boxes, the rules between them, and the numbers behind them, so the app keeps working at scale.
3. Introduce the building blocks in four groups, not as a list of names: getting the request in (DNS, CDN), sharing the work (load balancer, app servers), remembering data (cache, database), doing work later (queue, workers). Say that each section adds one box.
4. Explain the course pattern, problem → fix → new problem, with one example: more servers fix overload but break logins stored on one server.
5. Explain how a lesson works and why each part helps: video, article with an animation, lab in Python (10–30 lines, hidden tests on the server), practice session, quiz. Reassure viewers that basic Python is enough.
6. Teach the two habits: ask "what happens when this fails?", and put numbers on things (the 95% → 20× example).
7. End with what the viewer will be able to do by the end, mention the second course in one sentence, and point to the next video on scaling.

### Already known to the viewer

- Basic web development: what an HTTP request is, what a backend does, what a SQL table is.
- Has built or seen a simple CRUD app.
- Basic Python: functions, `if`, loops, lists and dictionaries.
- Nothing about system design yet.

### Out of scope

- How any building block works inside. Each one has its own video.
- Estimation maths, latency numbers, and terms like p99, SLO or SPOF (next video and the estimation article).
- The interview framework and the URL shortener design itself (final section).
- Level 2 topics (consensus, sagas, streams). Mention the second course in one sentence, nothing more.
- Prices, certificates, sign-up or platform navigation.
- Specific products (Redis, Kafka, AWS). Name the role of each box, not a vendor.

### Glossary

| Term | Meaning |
| --- | --- |
| System design | Turning "build an app that does X" into boxes, rules and numbers that keep working when many people use it at once |
| Server | A computer that runs your app and answers requests |
| Building block | One standard box in a design: DNS, CDN, load balancer, app server, cache, database, queue |
| DNS | The internet's phone book: turns a name like `food.app` into a server address |
| CDN | A network of servers near users that serves static files such as images and scripts |
| Load balancer | A box that spreads incoming requests across several servers and skips dead ones |
| Cache | Fast memory holding copies of popular data, so the database is asked less often |
| Database | Where the app's data is stored permanently; the source of truth |
| Queue | A waiting line of jobs that background workers pick up and do later |
| Lab | A hands-on exercise where you write the core code of a mechanism and hidden tests check it |
| Practice session | An interactive exercise where you make design choices or tune a simulation |

---

## V2. Scaling: From One Server to Many

- **Title (exact):** Scaling: From One Server to Many
- **Full article:** [foundations/articles/02-scaling.md](../foundations/articles/02-scaling.md)
- **Target length:** 5–8 minutes
- **Arc:** one server can't keep up → scale up, then scale out behind a load balancer → servers must be stateless, and single points of failure appear

### Article

Your food-delivery app runs on one server. It's fast, then it gets popular, and one evening the CPU sits at 100% and pages take ten seconds. Before choosing a fix, you need two words. **Latency** is how long one request takes, for example 120 ms to load a menu. **Throughput** is how many requests per second the system can handle, written as QPS. When a server is overloaded, requests wait in line, so latency climbs even before throughput hits its limit.

Averages hide the problem. An average of 100 ms can hide the fact that 1 request in 100 takes 3 seconds. That's why engineers use percentiles: **p50** is the latency half of all requests beat, and **p99** is the latency 99% beat. A p99 of 800 ms means 1 request in 100 is slower than 800 ms. The users in that slow tail are often the heaviest users, with the biggest carts.

Think of a street-food stall. A bigger griddle lets one cook make more dosas: that's **vertical scaling**, or scaling *up*. It needs no code changes, but there's a biggest machine you can buy, big machines cost disproportionately more, and one machine is still a **single point of failure**, or SPOF: if it dies, everything stops. Opening more counters with more cooks is **horizontal scaling**, or scaling *out*: identical machines behind a load balancer. Cost grows roughly in a straight line, and losing one machine leaves the others running.

More counters only work if someone sends each customer to the shortest line, and if any cook can serve any customer. In software, that means a load balancer, and **stateless servers**: a server keeps nothing between requests that another server would need. Here is what breaks without it. If a user's login session lives in one server's memory and that server dies, the user is logged out. The fix is to keep sessions in a shared store such as Redis, or in a signed token the client sends with every request, and to put uploaded files in object storage instead of a server's disk. Pinning each user to one server ("sticky sessions") only hides the state: when that server dies, its users are still logged out.

How reliable is "reliable"? **Availability** is the fraction of time the system works, counted in "nines". At 99.9%, you're down about 8.8 hours a year, or 43 minutes a month. At 99.99%, it's 53 minutes a year. Each extra nine costs roughly ten times more effort. Teams track this with three related terms: an **SLI** is a measurement (the share of requests that succeed in under 300 ms), an **SLO** is the internal target for it (99.9% over 30 days), and an **SLA** is a contract with customers that has penalties (99.5%, or a refund).

The standard setup is at least two of everything, spread across at least two **availability zones** (separate data centres in one region), sized so you can lose one server at peak. The app servers are now easy to scale. The database, which holds all the state, is the harder part.

### Key points

1. Open with the overloaded server: CPU at 100%, pages taking ten seconds.
2. Define latency and throughput, and explain why an overloaded server makes latency climb.
3. Explain percentiles (p50, p99) and why to watch the slow tail instead of the average.
4. Scale up vs scale out, using the street-food stall analogy (bigger griddle vs more counters), then map it back explicitly. Cover scale up's ceiling, its rising cost and the single point of failure.
5. Scale out needs a load balancer and stateless servers. Show the failure: a server dies and its users are logged out. Fix: sessions in Redis or a signed token, files in object storage. Warn that sticky sessions are a trap.
6. Availability in nines: 99.9% ≈ 8.8 h/year (43 min/month), 99.99% ≈ 53 min/year; each extra nine costs about 10× the effort.
7. Explain SLI vs SLO vs SLA and how they differ.
8. Close: at least two of everything across two availability zones, with room to lose one at peak. Next problem: the database holds the state and is the hardest part to scale.

### Already known to the viewer

- From V1: system design as boxes, rules and numbers; the building blocks at a high level (load balancer, cache, database, queue); the problem → fix → next problem pattern; the two habits.
- Basic web development: HTTP requests, backends, SQL tables.

### Out of scope

- Load balancer algorithms, health checks, L4 vs L7 (V4).
- Estimation maths: QPS from users, server counts, headroom percentages (estimation article, after this video).
- Database scaling: indexes, replicas, sharding (V6).
- How JWTs are signed (V9). Here, just say "a signed token".
- Autoscaling mechanics, multi-region and DNS failover (Course 2).
- Error budgets and burn rates (Course 2).

### Glossary

| Term | Meaning |
| --- | --- |
| Latency | How long one request takes, e.g. 120 ms |
| Throughput | How many requests per second a system handles (QPS) |
| QPS | Queries (requests) per second |
| p50 / p99 | The latency that 50% / 99% of requests are faster than |
| Vertical scaling (scale up) | Moving to a bigger machine with more CPU and memory |
| Horizontal scaling (scale out) | Adding more identical machines behind a load balancer |
| Load balancer | Spreads requests across servers |
| Stateless server | A server that keeps nothing between requests that another server would need |
| Session | The server-side record that a user is logged in |
| Sticky sessions | Pinning each user to one server; a trap that hides state in memory |
| Single point of failure (SPOF) | One part whose failure takes everything down |
| Availability | The fraction of time the system works, e.g. 99.9% |
| Availability zone | A separate data centre inside one cloud region |
| SLI | A measured indicator, e.g. % of requests that succeed in under 300 ms |
| SLO | Your internal target for an SLI, e.g. 99.9% over 30 days |
| SLA | A contract with customers, with penalties if it's missed |

---

## V3. Networking: The Path of a Request

- **Title (exact):** Networking: The Path of a Request
- **Full article:** [foundations/articles/04-request-path.md](../foundations/articles/04-request-path.md)
- **Target length:** 5–7 minutes
- **Arc:** "Why is the app slow in Patna but fast in Bengaluru?" → follow the hops; CDN and connection reuse → a lost response causes a retry and a duplicate order

### Article

A customer in Patna says the app is slow. A customer in Bengaluru, near your servers, says it's fast. The code is the same, so the time must be going somewhere between the phone and your servers. To find it, follow one request hop by hop.

Think of it like sending a letter. **DNS** is the phone book that turns a name like `food.app` into an address (an IP address). Browsers and resolvers cache the answer for a set time, called the record's TTL, and GeoDNS can return the address of the nearest region. **TCP** is registered post: delivery is confirmed and arrives in order, and lost pieces are re-sent. **UDP** is a postcard: fast, but nobody promises it arrives, which is fine for live video, voice calls and games, where late data is useless anyway. **HTTP** is the language the letter is written in, and **TLS** is the sealed envelope that keeps it private.

Setting up a TCP connection and then a TLS session each cost **round trips**: messages that travel there and back before any real data moves. A round trip inside a data centre takes about half a millisecond. Between India and the US it takes 150–250 ms. That's why most of a request's time is network round trips, not your code. The fixes are to reuse connections across requests (keep-alive) and to move content closer to users.

After the connection, the request passes several hops. A **CDN edge** serves static files such as menu photos and scripts from a location near the user; a cache hit there never reaches your servers. Then the **load balancer** picks a healthy app server. An **API gateway** handles jobs every request needs: checking who the user is, rate limits, routing and request logging. Then your stateless **service** runs the business logic and talks to the cache and database.

HTTP itself has improved. HTTP/1.1 sends one request at a time per connection. HTTP/2 sends many requests at once over one TCP connection. HTTP/3 does the same over QUIC, which runs on UDP, so one lost packet doesn't stall everything else.

So the Patna user's fix is a CDN for static files, warm reused connections, fewer and larger requests, and servers in regions closer to users. Other things break along the path too: a DNS provider outage makes the site unreachable (use two DNS providers), and an expired TLS certificate shows a security error (renew automatically and alert before expiry).

One last failure sets up the next lesson. The phone sends "place order", the server creates the order, and then the network drops the response. The app never hears back, so it retries, and the customer now has two orders and two charges.

### Key points

1. Open with the puzzle: slow in Patna, fast in Bengaluru, same code. The time is lost on the path.
2. Letter analogy, mapped back explicitly: DNS = phone book, TCP = registered post, UDP = postcard, HTTP = the language, TLS = sealed envelope.
3. DNS turns a name into an IP address and is cached for the record's TTL.
4. TCP vs UDP: when completeness matters vs when late data is useless.
5. Round trips are the main cost: about 0.5 ms inside a data centre vs 150–250 ms India ↔ US. Connection reuse (keep-alive) saves the setup.
6. The hops after the connection, in order: CDN edge → load balancer → API gateway → service → cache/database. Say what each does in one line, and that a CDN hit never reaches your servers.
7. HTTP/1.1 vs 2 vs 3, one line each.
8. The fix for the opening puzzle: CDN, warm connections, fewer requests, closer regions.
9. Cliffhanger: the response to "place order" is lost, the app retries, and the customer gets a duplicate order. This leads into the API design article (idempotency keys).

### Already known to the viewer

- From V1: building blocks at a high level (DNS, CDN, load balancer, cache, database).
- From V2: latency, throughput, p99, stateless servers, load balancer as a concept.
- From the estimation article: QPS, and latency numbers such as RAM vs SSD and round-trip times.

### Out of scope

- Load balancer algorithms and health checks (V4).
- Caching strategies and CDN cache headers (V5).
- API styles (REST, GraphQL, gRPC, WebSocket), status codes and pagination (API design article).
- How an idempotency key works. Only tease the duplicate-order problem.
- Packet-level details: the TCP three-way handshake, TLS cryptography, DNS record types, QUIC internals.
- Rate limiting and authentication details (V9, V10). The gateway just "checks who you are and applies limits".

### Glossary

| Term | Meaning |
| --- | --- |
| DNS | The system that turns a domain name into an IP address |
| IP address | The numeric address of a machine on the internet |
| TTL (DNS) | How long a DNS answer may be cached before it's asked again |
| GeoDNS | DNS that returns the address of the region nearest to the user |
| TCP | A protocol that delivers data reliably and in order, re-sending lost packets |
| UDP | A protocol that sends data without delivery or ordering guarantees; fast, best effort |
| TLS | Encryption for a connection; the "S" in HTTPS |
| Round trip | One message there and its reply back |
| Keep-alive | Reusing an open connection for many requests, avoiding setup round trips |
| CDN edge | A CDN server close to the user that serves cached static files |
| API gateway | The front door for API calls: authentication, rate limits, routing, logging |
| HTTP/2 | HTTP that sends many requests at once over one connection |
| HTTP/3 / QUIC | HTTP over QUIC, a protocol on UDP where one lost packet doesn't block the others |

---

## V4. Load Balancing: Sharing the Work

- **Title (exact):** Load Balancing: Sharing the Work
- **Full article:** [foundations/articles/06-load-balancing.md](../foundations/articles/06-load-balancing.md)
- **Target length:** 5–7 minutes
- **Arc:** traffic piles onto one server and a dead server still gets requests → algorithms plus health checks → the load balancer is itself a SPOF, and deploys cut requests → a standby pair and draining

### Article

Once you run more than one server, something has to decide which server gets each request, and it has to stop sending traffic to a server that has died. That's the **load balancer**.

Think of a guard at a bank door. The guard sends each customer to the shortest queue and skips counters whose clerk is on a break. Customers never need to know how many counters exist. The counters are your servers, the customers are requests, and checking whether a clerk is present is a **health check**.

A load balancer has four jobs. It spreads requests across servers using an algorithm. It health-checks each server, for example by calling `GET /health` every 5 seconds, and ejects a server after 2–3 failed checks. It can terminate TLS, so app servers deal with plain HTTP. And it drains a server before a deploy: no new requests go to it, but requests already running get about 30 seconds to finish.

The simplest algorithm is **round robin**: each server in turn. That works when requests cost about the same. But food-delivery requests don't: loading a menu is quick, while placing an order calls payments and can take seconds. With round robin, slow requests pile up on whichever server got them, while the others sit idle. **Least connections** sends each request to the server with the fewest requests in progress, so slow requests spread out naturally.

Smart algorithms need health checks, and here's the trap. A crashed server answers instantly with an error, so it always has the fewest open connections. Without health checks, least connections sends it almost **all** the traffic. With health checks, the dead server is ejected after a couple of failures and the others take over.

Load balancers work at one of two layers. A **layer 4** (L4) load balancer sees only IP addresses and ports. It's very fast and cheap, and it suits plain TCP services, databases, WebSockets and games. A **layer 7** (L7) load balancer reads the HTTP request itself: paths, headers and cookies. So it can send `/api/*` to one group of servers and `/static/*` to another. Web APIs usually use L7.

Two new problems remain. First, the load balancer itself is now a single point of failure. The fix is an active-passive pair sharing a floating IP address, or a managed load balancer that runs across several availability zones. Second, stopping a server for a deploy kills the requests it's handling. The fix is connection draining: stop sending it new requests, and let in-flight ones finish within about 30 seconds.

With traffic spread evenly and dead servers skipped, the next bottleneck moves down a layer: every server is now asking the database for the same menus again and again.

### Key points

1. Open: with several servers, something must pick one per request and avoid dead ones.
2. Bank-guard analogy, mapped back: guard = load balancer, counters = servers, a clerk on a break = a failed health check.
3. The four jobs: spread, health-check (every ~5 s, eject after 2–3 failures), terminate TLS, drain (~30 s).
4. Round robin works when requests cost the same; show slow requests piling up on one server when they don't.
5. Least connections fixes uneven request durations.
6. The trap: without health checks, least connections sends almost all traffic to a crashed server, because it errors instantly. Health checks fix it.
7. L4 vs L7: what each can see, and what each is used for.
8. New problems: the load balancer is a SPOF (fix: active-passive pair with a floating IP, or a managed multi-zone load balancer), and deploys cut requests (fix: draining).
9. Hand-off: the database now gets the same reads over and over → caching.

### Already known to the viewer

- From V2: scale out, stateless servers, SPOF, availability zones, p99, sticky sessions are a trap.
- From V3: the request path (DNS → CDN → load balancer → gateway → service), TLS, TCP.
- From the API design article: status codes, including 503 (service unavailable).

### Out of scope

- Consistent hashing as an algorithm (Course 2). At most, mention that it exists.
- Detailed weighted round robin, IP hash and slow-start configuration. One line at most.
- Specific product setup (AWS ALB/NLB, Nginx, Envoy config files).
- DNS-based or global load balancing across regions (Course 2).
- Caching (V5). Only hand off to it.

### Glossary

| Term | Meaning |
| --- | --- |
| Load balancer | Decides which server handles each request and stops sending traffic to dead servers |
| Health check | A regular test request (e.g. `GET /health` every 5 s) to see if a server is alive |
| Eject | Remove a server from rotation after it fails 2–3 health checks |
| Round robin | Send requests to each server in turn |
| Least connections | Send each request to the server with the fewest requests in progress |
| In-flight request | A request a server has started but not finished |
| Connection draining | Stop sending a server new requests and let in-flight ones finish (~30 s) before stopping it |
| Layer 4 (L4) load balancer | Routes by IP address and port only; fast; for TCP services, WebSockets, games |
| Layer 7 (L7) load balancer | Reads HTTP paths, headers and cookies; can route `/api/*` and `/static/*` differently |
| TLS termination | The load balancer decrypts HTTPS so app servers receive plain HTTP |
| Active-passive pair | Two load balancers where a standby takes over the shared (floating) IP if the active one dies |

---

## V5. Caching and CDNs

- **Title (exact):** Caching and CDNs
- **Full article:** [foundations/articles/07-caching.md](../foundations/articles/07-caching.md)
- **Target length:** 5–8 minutes
- **Arc:** the database is slow and overloaded by repeated reads → cache-aside in Redis plus a CDN → stale prices, stampedes and hot keys

### Article

Thousands of customers open the same popular restaurant's menu every evening. Each time, the app asks the database for the same rows. The database spends its time answering identical questions, and menus load slowly.

Think of a kitchen counter. You keep everyday spices on the counter instead of walking to the storeroom each time. You refill a jar when it runs out, and you throw spices out when they go stale. The counter is the **cache**, the storeroom is the database, and "stale" means exactly what it means in software: an old copy.

The standard pattern is **cache-aside**. To read a menu, the app first asks the cache (Redis), which takes about 1 ms. If the menu is there, that's a **hit**. If it isn't, that's a **miss**: the app reads the database, which takes about 10–50 ms, stores the result in the cache with a **TTL** (time to live, say 10 minutes), and returns it. To change a menu, the app updates the database and then **deletes** the cache key, so the next read loads the fresh value.

The numbers are why this matters. With a 95% **hit rate**, only 1 read in 20 reaches the database: about 20 times fewer database reads, and typical latency drops from about 30 ms to about 1 ms.

The cache is smaller than the database, so something has to be removed when it fills up. The default rule is **LRU**, least recently used: evict whatever hasn't been read for the longest. A TTL on every key is a safety net, so even a forgotten update is fixed eventually.

Every fix creates a new problem, and caches create three. The first is **stale data**: a restaurant raises a price, but the cache still holds the old one. Deleting the key on every write fixes most of it. Deleting is safer than updating the cache, because two writers updating at the same time can leave the older value in place. Never cache money-critical data such as checkout prices in shared caches.

The second is a **stampede**. A popular menu's key expires, and in that instant 1,000 requests miss at once and all hit the database. The fix is to let only one request rebuild the key while the others wait for it (single-flight), and to add a little randomness, called jitter, to TTLs so keys don't all expire together.

The third is a **hot key**: one key read so often that a single cache server can't keep up. Copying the key to several places, or adding a small in-process cache in front, spreads the load.

Static files get their own cache: the **CDN**, which keeps images and scripts in hundreds of locations near users. Give each file a **hashed filename**, such as `app.3f9a1c.js`, so a new release gets a new name instead of waiting for old copies to expire.

### Key points

1. Open: the same menu read thousands of times overloads and slows the database.
2. Kitchen-counter analogy, mapped back: counter = cache, storeroom = database, stale spices = stale data.
3. The cache-aside read path (hit ~1 ms; miss → database ~10–50 ms → store with TTL) and write path (update the database, then delete the key).
4. The payoff in numbers: 95% hit rate → 1 in 20 reads reaches the database → ~20× fewer database reads; ~30 ms → ~1 ms.
5. Eviction with LRU, plus a TTL on every key as a safety net.
6. Problem 1, stale data: fix with delete on write. Explain why delete beats update (the race). Never cache checkout prices.
7. Problem 2, stampede at expiry: fix with single-flight rebuild and TTL jitter.
8. Problem 3, hot keys: fix by copying the key, or an in-process cache in front.
9. CDNs for static files, with hashed filenames so a deploy gets new URLs.
10. Close by naming the next problem: the database still has to handle every write, and more data than one machine can hold → databases.

### Already known to the viewer

- From V2: latency, p99, stateless servers, Redis as a shared store for sessions.
- From V3: what a CDN edge is and that a CDN hit never reaches your servers.
- From V4: load balancing; the database is now the bottleneck.
- From the estimation article: reads usually far outnumber writes (100:1 for menus).

### Out of scope

- Write-through, write-back, write-around and read-through strategies in detail. Cache-aside only.
- LFU eviction and cache-sizing maths.
- Cache penetration and Bloom filters (Course 2).
- What to do when the whole cache cluster fails, change-data-capture invalidation, and the delete-on-write race with leases (Course 2).
- Redis internals, clustering and commands.
- CDN purge APIs and cache-header syntax beyond "long cache headers".

### Glossary

| Term | Meaning |
| --- | --- |
| Cache | Fast memory holding copies of frequently read data |
| Cache-aside | The app reads the cache first, loads from the database on a miss, and deletes the key on write |
| Hit / miss | The data was / wasn't in the cache |
| Hit rate | The share of reads served by the cache, e.g. 95% |
| TTL (cache) | Time to live: how long a cached value is kept before it expires |
| Stale data | A cached copy that no longer matches the database |
| Invalidate | Delete or expire a cached value because the source changed |
| LRU | Least recently used: evict the item not read for the longest |
| Stampede | Many requests missing on the same expired key at once and all hitting the database |
| Single-flight | Only one request rebuilds a missing key; the others wait for its result |
| Jitter | A small random amount added to a TTL so keys don't expire together |
| Hot key | One key read so often that one cache server can't keep up |
| CDN | A network of edge servers that cache static files near users |
| Hashed filename | A file name containing a fingerprint of its content, e.g. `app.3f9a1c.js` |

---

## V6. Databases: Choosing and Scaling

- **Title (exact):** Databases: Choosing and Scaling
- **Full articles:** [foundations/articles/08-choosing-a-database.md](../foundations/articles/08-choosing-a-database.md) (choosing) and [09-scaling-databases.md](../foundations/articles/09-scaling-databases.md) (scaling)
- **Target length:** 6–8 minutes
- **Arc:** one database can't handle the reads, writes and size → indexes, pooling, replicas, then shards → replication lag, hot shards and cross-shard joins

### Article

"SQL or NoSQL?" is the wrong first question. The right one is: what are the **access patterns**? Which queries run most often, how much data is there, how fast does it grow, and what must never be wrong?

Database families group by the job they're best at. **Relational** databases such as PostgreSQL are best at transactions and joins: orders, payments, users. **Key-value** stores such as Redis are best at very fast lookups by one key: sessions, carts. **Wide-column** and **time-series** stores are best at huge volumes of writes: chat history, metrics. **Search** engines are best at finding text and ranking results. For most products, the right first choice is Postgres, and you add a specialised store only when a real access pattern needs it. In the food-delivery app, orders live in Postgres, rider locations live in Redis, and restaurant search lives in a search engine.

Now the database starts to struggle. App servers scale out easily because they're stateless, but the database holds the state. So you take the steps in order, cheapest first.

Think of a library. The **catalogue** is an index: it finds a book without walking every shelf. **Photocopies** of the catalogue in other rooms are replicas. **Branches** split by the author's surname are shards.

Step one is an **index**: a sorted structure, usually a B-tree, that lets the database find rows without scanning the whole table. "My orders, newest first" goes from reading every order to jumping straight to one customer's rows. Indexes cost something on writes, because every insert must update every index, so you don't index everything.

Step two is **connection pooling**. A database handles only a few hundred connections, and 50 app servers with 20 connections each would need 1,000. A pooler such as PgBouncer lets many app connections share a few database connections.

Step three is **read replicas**. The **primary** takes every write, and replicas copy its changes and serve reads. This scales reads, not writes, and it creates **replication lag**: replicas can be milliseconds to seconds behind. Here's the visible symptom: a user saves a new name, reloads, and sees the old one, because the read went to a replica that hadn't caught up. The fix is **read-your-writes**: for about 5 seconds after a user's own write, send that user's reads to the primary.

The last step is **sharding**: splitting data across several databases, for example `shard = hash(user_id) % 4`. A good **shard key** appears in most queries, has many distinct values, and spreads load evenly. `user_id` is often good. `country` usually isn't, because one country can dominate. Even a good key can produce a **hot shard** when one big customer is far busier than the rest.

Sharding is a one-way door. Joins, transactions and unique checks across shards get hard, and changing the shard key later means migrating everything. So you use indexes, caching, replicas and a bigger machine first. Many large companies run on a few big Postgres primaries for years.

### Key points

1. Open: one database can't handle all the reads, writes and data. But first, choose by access pattern, not "SQL vs NoSQL".
2. Database families grouped by job (transactions, fast key lookups, huge write volumes, search). Default to Postgres. Show the food-delivery mapping (orders → Postgres, rider locations → Redis, search → a search engine).
3. The scaling ladder, cheapest first: index → pooling → (cache) → read replicas → sharding.
4. Library analogy, mapped back: catalogue = index, photocopies = replicas, branches = shards.
5. Index: a B-tree turns a full scan into a direct seek; indexes cost writes.
6. Connection pooling: 50 servers × 20 connections = 1,000, more than a database can take.
7. Read replicas scale reads, not writes. Show the "saved my name but see the old one" moment, then the read-your-writes fix (~5 s to the primary).
8. Sharding with `hash(user_id) % 4`; what makes a good shard key; the hot-shard problem.
9. Sharding is a one-way door: cross-shard joins and transactions get hard. Exhaust the cheaper steps first.
10. Close: next problem, slow side effects (receipts, notifications) blocking the order request → queues.

### Already known to the viewer

- From V2: stateless app servers, SPOF, scale up vs scale out.
- From V5: cache-aside and hit rates; caching is one rung of the ladder.
- From the estimation article: read/write ratios; one Postgres server handles roughly 5,000–20,000 simple queries per second.
- Basic SQL tables and queries.

### Out of scope

- Every database family in depth (graph, vector, document details). Group them; don't tour them.
- ACID letter by letter. At most one sentence on "transactions keep money correct".
- Composite index column order, `EXPLAIN` output, N+1 queries.
- Partitioning by month inside one database, failover, point-in-time recovery.
- Consistent hashing, rebalancing shards, shard-key case studies (Course 2).
- Exact replication protocols (synchronous vs asynchronous details; Course 2).

### Glossary

| Term | Meaning |
| --- | --- |
| Access pattern | Which queries run, how often, on how much data |
| Relational database | Tables with rows, joins and transactions, e.g. PostgreSQL |
| Key-value store | Very fast lookups by a single key, e.g. Redis |
| Index | A sorted structure (usually a B-tree) that finds rows without scanning the whole table |
| Full table scan | Reading every row to answer a query |
| Connection pooling | Letting many app connections share a few database connections (e.g. PgBouncer) |
| Primary | The database server that accepts all writes |
| Read replica | A copy of the primary that serves reads |
| Replication lag | How far a replica is behind the primary |
| Read-your-writes | Sending a user's reads to the primary for a few seconds after their own write |
| Sharding | Splitting data across several databases |
| Shard key | The column that decides which shard a row lives on, e.g. `user_id` |
| Hot shard | One shard receiving far more traffic than the others |

---

## V7. Queues: Do It Later, Do It Reliably

- **Title (exact):** Queues: Do It Later, Do It Reliably
- **Full article:** [foundations/articles/10-queues.md](../foundations/articles/10-queues.md)
- **Target length:** 5–7 minutes
- **Arc:** slow side effects block ordering and spikes overload workers → a queue between producers and workers → duplicates and poison messages → idempotent consumers, a DLQ, and the outbox

### Article

When a customer places an order, a lot has to happen: send a receipt, notify the restaurant, update analytics, award loyalty points. If the order request waits for all of it, ordering is slow, and one slow email provider can make ordering fail.

Think of the ticket rail in a restaurant kitchen. Waiters clip order tickets to a rail, and cooks pull them off at their own pace. During a rush, tickets wait on the rail instead of being dropped, and adding a cook clears the rail faster. The rail is the **queue**, the tickets are **messages**, the waiters are **producers**, and the cooks are **workers** (also called consumers).

So the order request does only what must happen right now, saving the order and taking payment, and returns. Everything else becomes a message on a queue. Workers process messages in the background. A spike becomes a longer queue instead of an outage. Say a dinner rush of 600 orders lands at once: the **queue depth** rises, workers drain it, and you add workers when the depth grows. The number that users feel is the **age of the oldest message**, because that's how late their receipt will be.

Queues come in three kinds. In a **work queue**, each message goes to one worker and is deleted once the worker confirms it: sending an email, resizing an image. In **pub/sub**, each message goes to every subscriber: one event notifying several systems. In a **log**, messages are kept for days, and several independent readers can each replay them: event streams and analytics.

Queues have a delivery promise, and the practical one is **at least once**: a message is never lost, but it might arrive twice. Here's how. A worker sends the receipt, then crashes before it **acknowledges** the message. The queue can't tell the work was done, so it delivers the message again, and the customer gets two receipts. The fix isn't a better queue. It's an **idempotent consumer**: before acting, the worker checks whether this message id was already processed, for example in a table of processed ids, and skips it if so. It acknowledges only after the work succeeds.

The second failure is a **poison message**: one that fails every time, for example because its data is malformed. Without protection, it's retried forever and blocks a worker. The fix is to retry a few times with growing waits (backoff), then move it to a **dead-letter queue** (DLQ) and alert a human.

One more gap remains. What if the database saves the order, but publishing the "order placed" message fails? Then nobody hears about the order. That problem has a standard fix, the transactional outbox, which comes in the next course.

### Key points

1. Open: the order request waits on receipts, notifications and analytics; one slow provider breaks ordering.
2. Ticket-rail analogy, mapped back: rail = queue, ticket = message, waiter = producer, cook = worker.
3. The pattern: do the essentials synchronously, return 201 right away, and turn the rest into messages.
4. Spikes become queue depth, not outages. Show a 600-order dinner rush. The age of the oldest message is the delay users feel; scale workers on depth.
5. Work queue vs pub/sub vs log: who receives each message, and whether it's kept.
6. At-least-once delivery: show the crash before acknowledgement → a duplicate receipt. Fix: an idempotent consumer, and acknowledge only after success.
7. The poison message blocks a worker. Fix: a few retries with backoff, then a dead-letter queue and an alert.
8. Close with the next problem: the database commit succeeds but publishing fails → the outbox, in Course 2.

### Already known to the viewer

- From V2: scale out, stateless workers.
- From the API design article: idempotency keys for safe client retries, and the `201 Created` status code. Here the same idea moves to consumers.
- From V6: Postgres as the store for orders.

### Out of scope

- How the transactional outbox works (Course 2). Only name the gap.
- Kafka partitions, consumer groups, offsets and ordering per key (Course 2). At most: "a log can keep events in order per order id".
- Exactly-once delivery claims.
- Visibility-timeout tuning, broker configuration, specific products in depth.
- Back-pressure and bounded queues beyond one sentence.

### Glossary

| Term | Meaning |
| --- | --- |
| Queue | A waiting line of messages that workers process in order of arrival |
| Message | One unit of work or one event on a queue |
| Producer | The part of the system that puts messages on the queue |
| Worker (consumer) | A background process that takes messages and does the work |
| Queue depth | How many messages are waiting |
| Acknowledge (ack) | A worker telling the queue a message is done, so it can be removed |
| Work queue | Each message goes to one worker |
| Pub/sub | Each message goes to every subscriber |
| Log (stream) | Messages are kept for days and can be replayed by several readers |
| At-least-once delivery | Messages are never lost but may be delivered more than once |
| Idempotent consumer | A worker that produces the same result whether a message arrives once or twice |
| Poison message | A message that fails every time it's processed |
| Backoff | Waiting longer between each retry |
| Dead-letter queue (DLQ) | A separate queue for messages that kept failing, for a human to inspect |

---

## V8. Storage and Search

- **Title (exact):** Storage and Search
- **Full article:** [foundations/articles/11-storage-and-search.md](../foundations/articles/11-storage-and-search.md)
- **Target length:** 5–7 minutes
- **Arc:** photos bloat the database and `LIKE '%biryani%'` is slow → object storage with presigned URLs, and an inverted index fed by change data capture → index drift, bandwidth bills and leaked files

### Article

Two kinds of data don't fit well in your main database: **big files**, like the photos on every menu, and **text people search**, like "biryani near me".

Think of a warehouse with an index-card box. Big items go to the **warehouse**, and your records keep only a slip saying where each item is. For finding things, think of the **index at the back of a book**: it lists every word and the pages it appears on.

Start with files. Storing images in the database bloats backups, wastes the database's memory, and slows replicas. Instead, store the file in **object storage**, such as S3, which holds files of any size and serves them whole over HTTP. The database keeps only the file's key, such as `menus/42/biryani.webp`.

Uploads shouldn't pass through your app servers either, because large files would tie them up. So the app asks your API for permission, and the API returns a **presigned URL**: a link that allows one upload (a PUT) to one key, valid for about 5 minutes. The phone uploads the bytes straight to object storage. Then a storage event triggers a worker that resizes the image and converts it to a smaller format, and users load it through the CDN. The URL itself is the permission: short-lived and scoped to one file.

Now search. `LIKE '%biryani%'` reads every row and can't rank results. A search engine builds an **inverted index**: for each word, the list of documents that contain it. "Biryani" maps to restaurants 12, 48 and 301. "Chicken" maps to 12, 77, 301 and 455. A search for "chicken biryani" intersects the two lists, giving 12 and 301, then ranks them by relevance and distance.

The database is still the source of truth, and the index is a copy. Writing to both from your app is called a **dual write**, and if one of the two writes fails, they drift apart. The better way is **change data capture** (CDC): stream every change out of the database's own change log and into the indexer. Even then, the index lags a little. Search might show a restaurant that closed a minute ago, so the app checks the live "open" flag in the database before accepting an order.

Search-as-you-type, or **typeahead**, is a search on every keystroke, so it must be cheap. Wait about 150 ms after the last keystroke before searching (**debounce**). Cache results per prefix, because "bir" is typed millions of times. And precompute the top suggestions for popular prefixes ahead of time.

Each fix brings its own new problems: indexes drifting from the database, huge bandwidth bills from images, and private files leaking. The standard answers are CDC, a CDN with resized modern image formats, and private buckets with short-lived signed URLs.

### Key points

1. Open: menu photos bloat the database, and `LIKE '%biryani%'` is slow and can't rank.
2. Analogies, mapped back: warehouse + slip = object storage + key in the database; book index = inverted index.
3. Why files don't belong in the database (backups, memory, replicas). Store the file in object storage and its key in the database.
4. The presigned upload flow, step by step: ask the API → get a URL valid ~5 min for one PUT to one key → upload directly → a worker resizes → served through the CDN. The bytes never touch the app servers.
5. Build an inverted index from three restaurants on screen, then intersect for "chicken biryani" → [12, 301].
6. Dual writes drift; change data capture keeps the index in sync.
7. The index lags, so check the live "open" flag in the database before accepting an order.
8. Typeahead: debounce ~150 ms, cache per prefix, precompute popular prefixes.
9. Close: the new problems (index drift, bandwidth bills, leaked files) and their standard fixes, then hand off to the lab.

### Already known to the viewer

- From V3 and V5: what a CDN is; caching per key.
- From V6: Postgres as the source of truth; Elasticsearch named as the search store.
- From V7: workers and queues processing events in the background.
- From V2: stateless servers keep uploaded files in object storage (named, not explained).

### Out of scope

- Block storage vs file storage in depth (one line at most).
- Storage tiers and lifecycle rules, multipart and resumable upload mechanics.
- Search ranking algorithms, Elasticsearch internals, full-text search inside Postgres, vector search.
- How CDC tools work inside (Debezium, Kafka). Say "stream changes out of the database's change log".
- Index alias swaps and reindexing (Course 2).
- Tries and how suggestions are computed in detail.

### Glossary

| Term | Meaning |
| --- | --- |
| Object storage | Storage for whole files of any size, served over HTTP (e.g. S3) |
| Object key | The name/path of a file in object storage, e.g. `menus/42/biryani.webp` |
| Presigned URL | A short-lived link that allows one specific upload or download, with no other access |
| Inverted index | For each word, the list of documents that contain it |
| Search engine | A system built for full-text search and ranking (e.g. Elasticsearch) |
| Source of truth | The system whose data is authoritative; here, the database |
| Dual write | The app writing the same change to two systems; they drift if one write fails |
| Change data capture (CDC) | Streaming every change out of the database's change log to other systems |
| Index lag | The delay before a database change appears in the search index |
| Typeahead | Suggestions shown while the user types |
| Debounce | Waiting a short time (~150 ms) after the last keystroke before searching |

---

## V9. Security: Who Are You, and What May You Do?

- **Title (exact):** Security: Who Are You, and What May You Do?
- **Full article:** [foundations/articles/12-security-basics.md](../foundations/articles/12-security-basics.md)
- **Target length:** 6–8 minutes
- **Arc:** anyone can call the API and read others' orders → authentication, authorization and encryption → stolen tokens, IDOR and injection

### Article

Every API is public the moment it's on the internet. Anyone can send requests to it, not just your app. Security in system design comes down to three questions: **who are you** (authentication), **what may you do** (authorization), and **is the data protected**?

Think of an office building. Reception checks your ID and gives you a badge: that's **authentication**. The badge opens only certain floors: that's **authorization**. The badge stops working at the end of the day: that's **token expiry**. Sensitive papers travel in locked bags: that's **encryption**.

There are two common ways to remember who someone is. With **server sessions**, the client holds a random session id in a cookie, and the server looks it up in a store such as Redis. Revoking access is instant: delete the session. With **signed tokens**, usually a **JWT**, the client holds a token made of three parts: a header, a payload and a signature. The payload might say `{ "sub": "user_123", "role": "customer", "exp": … }`. Anyone can read it, because it's only encoded, not encrypted. But nobody can change it without the server's secret, because the signature is computed over the content. Change "customer" to "admin" and the signature no longer matches. So never put secrets in a JWT. Because a JWT can't easily be revoked before it expires, the common setup is a short-lived **access token** (about 15 minutes) plus a long-lived **refresh token** that the server can revoke.

Two status codes keep these steps apart. **401 Unauthorized** means "we don't know who you are": the token is missing, invalid or expired. **403 Forbidden** means "we know who you are, and you're not allowed".

Now the most common API bug, **IDOR**. A logged-in customer opens `/orders/48213`, then changes the URL to `/orders/48214`, and sees a stranger's order, with their address. Authentication passed. What nobody checked was **ownership**. The fix is to check that the resource belongs to the caller on every request, in the service, not just by hiding buttons in the app. Random, unguessable ids help, but they don't replace the check.

Protecting the data itself means TLS on every connection, encryption on disk, and passwords that are never stored: only a slow hash such as bcrypt or argon2. Secrets like database passwords belong in a secrets manager, never in code or Git.

Three classic attacks round it out. **SQL injection** turns user input into part of a query (`' OR 1=1 --`); parameterised queries stop it. **XSS** injects a script that runs in other users' browsers; escaping output stops it. **CSRF** tricks your browser into sending a request with your cookies from another site; SameSite cookies stop it.

One problem remains: a stolen token still works until it expires. Short expiry helps, and the next course shows how rotating refresh tokens catch a thief.

### Key points

1. Open: the API is public; without checks, anyone can read others' orders.
2. The three questions: authentication, authorization, data protection.
3. Office-building analogy, mapped back: reception + badge = authentication, floors = authorization, badge expiry = token expiry, locked bags = encryption.
4. Sessions vs JWTs: where state lives, and how revocation differs.
5. Decode a JWT on screen: the payload is readable by anyone, but tampering breaks the signature. Never put secrets in it.
6. The hybrid: ~15-minute access token plus a revocable refresh token.
7. 401 vs 403, kept clearly apart.
8. The IDOR attack (48213 → 48214) blocked by an ownership check on every request, in the service.
9. Data protection in one breath: TLS, encryption at rest, hashed passwords (bcrypt/argon2), secrets in a secrets manager.
10. Three classic attacks, each with its defence: SQL injection, XSS, CSRF.
11. Close: stolen tokens are the next problem (short expiry now; rotation in Course 2).

### Already known to the viewer

- From V2: sessions, stateless servers, sessions in Redis or a signed token.
- From V3: TLS and the API gateway (which verifies tokens).
- From the API design article: status codes, including 401, 403 and 404.
- Basic SQL and how a web page runs JavaScript.

### Out of scope

- OAuth 2.0, OpenID Connect, PKCE and refresh-token rotation with reuse detection (Course 2).
- mTLS, zero trust, envelope encryption and KMS details (Course 2).
- The maths of HMAC or hashing. Say "the signature is computed with a secret".
- RBAC and row-level security beyond one sentence.
- DDoS, WAFs, CAPTCHA and credential stuffing.
- Card tokenisation and PCI rules.

### Glossary

| Term | Meaning |
| --- | --- |
| Authentication (AuthN) | Proving who you are |
| Authorization (AuthZ) | Deciding what you're allowed to do |
| Session | A random id in a cookie that the server looks up to find the logged-in user |
| JWT | A signed token: header.payload.signature; readable by anyone, tamper-proof without the secret |
| Signature | A value computed from the token's content and a secret; any change breaks it |
| Access token | A short-lived token (~15 min) sent with each request |
| Refresh token | A long-lived token used to get new access tokens; the server can revoke it |
| 401 Unauthorized | "We don't know who you are": missing, invalid or expired token |
| 403 Forbidden | "We know who you are, and you're not allowed" |
| IDOR | Accessing other users' data by changing an id, because ownership isn't checked |
| Ownership check | Verifying that the requested resource belongs to the caller |
| Password hash | A one-way, deliberately slow transformation of a password (bcrypt, argon2) |
| SQL injection | User input becoming part of a database query |
| XSS | An injected script running in other users' browsers |
| CSRF | Another site making your browser send a request with your cookies |

---

## V10. Resilience Basics: Rate Limits, Timeouts and Retries

- **Title (exact):** Resilience Basics: Rate Limits, Timeouts and Retries
- **Full article:** [foundations/articles/13-rate-limits-retries.md](../foundations/articles/13-rate-limits-retries.md)
- **Target length:** 6–8 minutes
- **Arc:** a scraper floods the API, and a slow payment provider freezes checkout → token bucket, timeouts, backoff with jitter, circuit breaker → retries multiply across layers (sets up Course 2)

### Article

Two forces threaten a healthy system from outside. One is **too much traffic**: a bot scraping every menu, a buggy app stuck in a loop. The other is **failing dependencies**: a payment provider that suddenly takes 30 seconds to answer.

Think of the fuse box at home. A limit on how much power one appliance may draw protects the house's wiring: that's a **rate limiter**. A breaker that trips to isolate a fault, then lets you try again later: that's a **circuit breaker**.

A rate limiter gives each client (a user, an IP address or an API key) a number of requests over time, and answers the rest with **429 Too Many Requests** plus a `Retry-After` header saying when to try again. The most common algorithm is the **token bucket**. Each client has a bucket of tokens. Tokens refill at a steady rate, up to the bucket's capacity, and each request spends one token. With no token left, the request gets a 429. The capacity sets how big a burst is allowed, and the refill rate sets the long-run limit. So a real user who opens the app and fires ten requests at once gets through, while a scraper sending a steady flood is held to the refill rate. In production, the counters live in Redis, so every API server sees the same numbers.

Now the slow dependency. Every network call needs a **timeout**. Without one, a hung payment provider holds a thread forever. When every thread is waiting, your whole service stops, even for requests that never touch payments. Base each timeout on data: the dependency's p99 latency plus a margin. If the p99 is 120 ms, a 300 ms timeout fits; 30 seconds doesn't.

Timeouts lead to **retries**, and retries done naively make outages worse. There are four rules. Only retry operations that are safe to repeat, or that carry an idempotency key. Wait longer each time, which is **exponential backoff**: 100, 200, 400 ms, up to a maximum. Add **jitter**, a random amount within each wait, so a thousand clients don't all retry at the same instant. And limit the attempts to 2–3, at one layer of the stack only.

If a dependency keeps failing, stop calling it. A **circuit breaker** wraps the calls and watches the results. Normally it's **closed**, and calls go through. After too many failures it **opens**, and calls fail instantly or use a fallback, such as "offers unavailable right now", instead of waiting for timeouts. After a cooldown it goes **half-open** and lets one trial call through. If the trial succeeds it closes again; if it fails, it opens again.

Here's the next problem. If four layers of your system each try a call three times, one user request can become 3 × 3 × 3 × 3 = 81 calls to the bottom service, exactly when it's struggling. The next course shows how this turns a ten-second outage into an hour-long one.

### Key points

1. Open with two threats: a scraper flooding the API, and a slow payment provider freezing checkout.
2. Fuse-box analogy, mapped back: per-appliance limit = rate limiter, trip switch = circuit breaker.
3. Rate limiting: per client, 429 + `Retry-After`.
4. Token bucket animated: refill rate, capacity, one token per request. Capacity = burst size, refill rate = long-run limit. Show a bursty real user getting through vs a scraper held down. Counters live in Redis so all servers agree.
5. Timeouts: show a hung dependency eating every thread. Set the timeout from p99 plus a margin (p99 120 ms → 300 ms).
6. The four retry rules: idempotent only, exponential backoff, jitter, 2–3 attempts at one layer. Show synchronised retries vs jittered ones.
7. Circuit breaker state machine: closed → open → half-open → closed or open, with a fallback while open.
8. Close: retries multiply across layers (3⁴ = 81), which sets up Course 2's resilience section. Hand off to the token-bucket lab.

### Already known to the viewer

- From V2: p99 latency.
- From V3: the API gateway applies rate limits (named, not explained).
- From the API design article: status code 429; idempotency keys make retries safe.
- From V7: retries with backoff for messages; idempotent consumers.

### Out of scope

- Leaky bucket, fixed-window and sliding-window algorithms in detail (one line at most, or skip).
- Lua scripts, atomicity details, fail-open vs fail-closed policy (one sentence at most).
- Retry budgets, bulkheads, load shedding, deadline propagation and metastable failure (Course 2).
- Breaker thresholds and configuration numbers.
- DDoS protection and WAFs.

### Glossary

| Term | Meaning |
| --- | --- |
| Rate limiter | Caps how many requests a client may make over time |
| 429 Too Many Requests | The status code for a rate-limited request |
| Retry-After | A response header telling the client when to try again |
| Token bucket | A bucket that refills at a steady rate up to a capacity; each request spends one token |
| Capacity | The maximum tokens in the bucket; sets the burst size |
| Refill rate | Tokens added per second; sets the long-run limit |
| Dependency | Another service your service calls, e.g. a payment provider |
| Timeout | The maximum time to wait for a call before giving up |
| Retry | Trying a failed call again |
| Exponential backoff | Doubling the wait before each retry, up to a maximum |
| Jitter | A random amount added to each wait so clients don't retry in sync |
| Circuit breaker | Stops calling a failing dependency for a while, failing fast instead |
| Closed / open / half-open | Calls flow / calls fail fast / one trial call is allowed |
| Fallback | A safe default used when a dependency is unavailable |

---

## V11. Observability and Safe Deploys

- **Title (exact):** Observability and Safe Deploys
- **Full article:** [foundations/articles/14-observability-deploys.md](../foundations/articles/14-observability-deploys.md)
- **Target length:** 6–8 minutes
- **Arc:** "It's slow, and we don't know why", and deploys are scary → metrics, logs and traces; canaries → alert fatigue → symptom alerts and SLOs

### Article

A customer reports that checkout is slow. Your team looks at the servers: CPU is fine, nothing has crashed, and nobody knows where to start. Separately, every release feels risky, because the last one broke ordering for an hour. Both problems come down to visibility.

Think of a car dashboard. **Metrics** are the gauges, such as speed and fuel. **Logs** are the trip diary. **Traces** are the GPS route through every stop. **Alerts** are the warning lights.

**Metrics** are numbers over time: requests per second, error percentage, p99 latency. They answer "is something wrong, and since when?" **Logs** are timestamped events with details, and they answer "what exactly happened to this request?" **Traces** follow one request through every service with timings, and they answer "which hop is slow?" A **trace id**, created at the edge and passed along in a header, ties all three together. So you can go from a spike on a graph, to the slow traces behind it, to their logs. In the checkout case, one trace across five services shows that four took a few milliseconds and the pricing service took two seconds.

For every service, watch the four **golden signals**: latency, traffic, errors, and saturation (how full it is: CPU, memory, queue depth). Also watch a **business metric**, such as orders per minute by city. A payment bug can look healthy on CPU graphs while orders drop to zero.

Latency is usually reported as a percentile, and you can compute one by hand. A **p95** of 400 ms means 95% of requests finished in 400 ms or less. Sort the latencies, then take the value at position 0.95 × n, rounded up. With 20 requests, that's the 19th value in sorted order.

Alerts should wake someone only when users are hurting: an error rate above 1%, a p99 above 500 ms, orders per minute down 30%. Alerting on causes, like a CPU at 80%, wakes people for things that don't matter, until everyone ignores the pager. That's called **alert fatigue**.

Now deploys. Most outages start with a change, so the goal is to limit how many users one bad change can reach. A **big-bang** release sends everyone to the new version at once; if it's broken, everyone sees it. A **canary** release sends 1% of traffic first, then 10%, 50% and 100%, comparing metrics at each step. With automatic rollback, a bad release that raises errors is reversed while only a small share of users have seen it.

Database changes need the same care. Renaming a column in one step breaks the old code still running during the deploy. So you **expand and contract**: add the new column and write to both, backfill old rows, switch reads to the new column, and remove the old column in a later release.

The open question is how to choose the right alert thresholds without paging people for nothing. The next course answers it with SLOs and burn-rate alerts.

### Key points

1. Open: "it's slow and we don't know why", plus the fear of every release.
2. Car-dashboard analogy, mapped back: gauges = metrics, trip diary = logs, GPS route = traces, warning lights = alerts.
3. The three signals and the question each answers. A trace id ties them together.
4. Show one trace across five services finding the slow hop.
5. The four golden signals, plus a business metric (orders/min by city) and why it catches what CPU graphs miss.
6. Computing a p95 by hand: sort, take position ⌈0.95 × n⌉ (20 values → the 19th). This ties into the terminal lab.
7. Alert on symptoms, not causes; explain alert fatigue.
8. Big-bang vs canary (1% → 10% → 50% → 100%) with automatic rollback: how many users hit the bug.
9. Expand and contract for database changes, in four steps.
10. Close: picking alert thresholds well is the next problem → SLOs and burn rates in Course 2. Hand off to the latency lab.

### Already known to the viewer

- From V2: latency, p50/p99, SLI/SLO/SLA terms.
- From V3: the API gateway at the edge (where a trace id can start).
- From V10: timeouts and circuit breakers.
- From V6 and V7: databases and queues (queue depth as saturation).

### Out of scope

- Burn rates, error budgets and multi-window alerts (Course 2).
- Tool configuration (Prometheus, Grafana, OpenTelemetry setup). Name at most one.
- Trace sampling and exemplars.
- Rolling and blue-green deploys and feature flags in detail (one line at most).
- Online migration tools.
- Incident management roles and postmortems (Course 2).

### Glossary

| Term | Meaning |
| --- | --- |
| Observability | Being able to tell from the outside what's wrong inside a system, where, and why |
| Metric | A number tracked over time, e.g. error rate or p99 latency |
| Log | A timestamped record of one event, with details |
| Trace | One request's path through every service, with timings |
| Trace id | An id created at the edge and passed along, linking metrics, traces and logs |
| Golden signals | Latency, traffic, errors and saturation |
| Saturation | How full a resource is: CPU, memory, queue depth, connections |
| p95 | The latency 95% of requests beat; the value at position ⌈0.95 × n⌉ in sorted order |
| Symptom alert | An alert on user pain (errors, latency, orders dropping) |
| Alert fatigue | People ignoring alerts because too many don't matter |
| Big-bang deploy | Moving all traffic to a new version at once |
| Canary deploy | Releasing to a small share of traffic first, then growing it step by step |
| Automatic rollback | Reverting a release automatically when its metrics get worse |
| Expand and contract | Changing a database schema in safe steps across several releases |

---

## V12. Your First Design: A URL Shortener

- **Title (exact):** Your First Design: A URL Shortener
- **Full articles:** [foundations/articles/16-design-url-shortener.md](../foundations/articles/16-design-url-shortener.md) (main) and [15-interview-framework.md](../foundations/articles/15-interview-framework.md) (the seven steps)
- **Target length:** 7–9 minutes
- **Arc:** "Design bit.ly" in 45 minutes → walk all seven steps → viral links (hot keys) and abuse

### Article

An interviewer says: "Design a URL shortener like bit.ly. You have 45 minutes." The trick is not to start drawing boxes. You walk through seven steps: requirements, estimates, API, data model, high-level design, a deep dive, and bottlenecks.

**Requirements.** The functional ones: turn a long URL into a short code, and redirect anyone who opens the short link. Custom aliases are optional. The non-functional ones: redirects must be fast (under 50 ms) and highly available, because a broken short link is broken everywhere it was shared. Codes must be unique and short.

**Estimates.** Say 100 million new links a month. That's about 40 writes per second. Links are clicked far more often than created; at 100 reads per write, that's about 4,000 redirects a second on average and around 10,000 at peak. Storing 500 bytes per link for five years is about 3 TB. How long must codes be? Over five years you'll create about 6 billion links. Using 62 characters (digits plus lower- and upper-case letters), six characters give about 57 billion combinations, so 6–7 characters is plenty. The conclusion: writes are tiny, so **reads** and **availability** are the real problem.

**API.** `POST /v1/links` creates a link and returns its code. `GET /{code}` redirects. Here's a real choice: a **301** redirect is permanent, so browsers cache it and skip you next time, which is fast but loses click counts. A **302** is temporary, so every click comes through you. If analytics matter, choose 302.

**Data model.** One table: `links(code, long_url, created_at, owner_id, expires_at)`, looked up by its primary key `code`, with no joins. Postgres works well here; a key-value store would too. What matters more is the cache in front.

**Generating codes.** The classic choice is a counter converted to **base62**. Base62 writes a number using 0–9, a–z and A–Z, so 100,000 becomes `q0U`. Codes are unique by construction. To keep one global counter from becoming a bottleneck, each server takes a **block of ids**, for example the first million, then the next. Watch one trap: if a user reserves the custom alias `q0W` and the counter later produces `q0W`, two URLs share one code. So check whether a generated code is already taken and skip it, or keep aliases in a separate namespace.

**High-level design.** The redirect path is the hot path: load balancer → redirect service → Redis cache (around 99% hits) → Postgres replicas on a miss. Counting clicks must not slow redirects, so each click becomes an event on a queue, and workers count them separately.

**Bottlenecks and failures.** If Redis dies, fall back to the database replicas and warm the cache back up. If the database primary dies, redirects keep working from the replicas and cache, and only link creation pauses. Two problems stay open: a link that goes viral becomes a hot key, needing edge and in-process caching, and spammers will shorten phishing links, needing rate limits and URL checks.

### Key points

1. Open: "design bit.ly in 45 minutes", and why you don't start by drawing boxes.
2. Name the seven steps once, then walk them in order (group them as: understand the problem, sketch the shape, stress-test it).
3. Requirements: functional vs non-functional. A broken link is broken everywhere, so availability matters most.
4. Estimates written live: 100M links/month ≈ 40 writes/s; 100:1 → ~4,000 reads/s average, ~10,000 at peak; ~3 TB over 5 years; 62⁶ ≈ 57 billion → 6–7 characters. Conclusion: reads and availability are the real problem.
5. The API, and 301 vs 302 as a trade-off (speed vs analytics).
6. Data model: one table, a primary-key lookup, the cache in front matters most.
7. Code generation: counter → base62 animation (100,000 → `q0U`); blocks of ids per server; the alias-collision trap and its fix.
8. High-level diagram with the hot redirect path highlighted; clicks counted asynchronously through a queue.
9. Failure round: Redis down, primary down.
10. Close: viral links (hot keys) and abuse as the next problems; hand off to the capstone lab.

### Already known to the viewer

- All Level 1 lessons: estimation (DAU → QPS, read/write ratio), API design (status codes, idempotency), load balancing, cache-aside and hot keys, Postgres with read replicas and failover, queues and workers, rate limits.
- The interview framework article: the seven steps and their time budget.

### Out of scope

- Hash-based and random code generation in detail (one line comparing them at most).
- Snowflake-style id generators and distributed counters (Course 2).
- Sharding the links table (one line at most).
- The analytics store and click pipeline internals.
- Malicious-URL detection and Bloom filters (Course 2).
- Interview tips beyond the seven steps (the framework article covers them).

### Glossary

| Term | Meaning |
| --- | --- |
| URL shortener | A service that maps a short code to a long URL and redirects to it |
| Short code | The short id in the link, e.g. `q0U` |
| Functional requirement | What the system must do |
| Non-functional requirement | How well it must do it: speed, scale, availability |
| Redirect | A response telling the browser to go to another URL |
| 301 redirect | Permanent; browsers cache it, so clicks stop reaching you |
| 302 redirect | Temporary; every click comes through your service |
| Base62 | Writing numbers with 62 characters (0–9, a–z, A–Z) |
| Id block | A range of ids reserved by one server so it doesn't need a global counter for each link |
| Custom alias | A code chosen by the user, e.g. `sho.rt/biryani` |
| Hot path | The request path that carries most traffic; here, redirects |
| Hot key | One code clicked so often it overloads one cache server |
