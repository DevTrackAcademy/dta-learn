"What happens when you type a URL and press Enter?" is a classic interview opener because the answer touches every layer of a system. Knowing the hops tells you where time goes and where things break.

::video[Networking: The Path of a Request]()

## Think of it like sending a letter

**DNS** is the phone book that turns a name into an address. **TCP** is registered post: delivery is confirmed and in order. **UDP** is a postcard: fast, but nobody promises it arrives. **HTTP** is the language the letter is written in, and **TLS** is the sealed envelope.

## The hops

Step through a real request below. Compare an API write with a static image, and turn on "second visit" to see what caching and connection reuse save.

::interactive[sd-request-path]{"width":"wide","title":"The path of a request","caption":"Most of the time is network round trips, not your code."}

| Hop | Job | Notes |
| --- | --- | --- |
| **DNS** | Name → IP address | Cached by browsers and resolvers for the record's TTL. GeoDNS can return the nearest region. |
| **TCP + TLS** | Reliable, encrypted connection | Costs round trips; reused across requests (keep-alive). HTTP/3 runs over QUIC (UDP) with faster setup. |
| **CDN edge** | Serve static files close to users | Images, JS, CSS. A cache hit never reaches your servers. |
| **Load balancer** | Spread traffic over healthy servers | Next section. |
| **API gateway** | Cross-cutting concerns | Authentication, rate limits, routing, request logging. |
| **Service** | Your business logic | Stateless; talks to cache and database. |
| **Cache / database** | Data | Next sections. |

## TCP or UDP?

| | TCP | UDP |
| --- | --- | --- |
| Delivery | Guaranteed, in order, retransmits lost packets | Best effort, no ordering |
| Setup | Handshake first | None |
| Use for | Web pages, APIs, databases, anything that must be complete | Live video, voice calls, games, DNS lookups: when late data is useless |

:::info HTTP versions in one line each
**HTTP/1.1**: one request at a time per connection. **HTTP/2**: many requests multiplexed over one TCP connection. **HTTP/3**: the same over QUIC (UDP), so one lost packet doesn't stall everything.
:::

## What breaks along the path

| Failure | What users see | Fix |
| --- | --- | --- |
| DNS provider outage | "Site can't be reached" | Two DNS providers, sensible TTLs |
| Users far from your servers | Slow first load | CDN for static files; regions closer to users |
| Too many round trips | Slow mobile app (high latency per request) | Fewer, larger requests; HTTP/2; a backend-for-frontend that aggregates calls |
| Expired TLS certificate | Browser security error | Automated renewal (Let's Encrypt, ACM) and expiry alerts |

## Say this in the interview

> "Client to DNS, then the CDN for static assets, then a load balancer and an API gateway that handles auth and rate limiting, then stateless services backed by a cache and a database. The biggest latency costs are round trips, so I'd keep connections warm and keep static content at the edge."
