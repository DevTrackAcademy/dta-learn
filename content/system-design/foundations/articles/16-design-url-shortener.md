Let's run the framework end to end on the classic question: **"Design a URL shortener like bit.ly."** Read it as a model answer, then build its core in the capstone lab.

::video[Your First Design: A URL Shortener]()

## 1. Requirements

**Functional**
- Shorten a long URL into a short code: `sho.rt/q0U` → `https://…`
- Redirect anyone who opens the short link.
- Optional: custom aliases (`sho.rt/biryani`), click counts, expiry.

**Non-functional**
- Redirects must be **fast** (< 50 ms at our edge) and **highly available**. A broken short link is a broken link everywhere it was shared.
- Codes must be **unique** and should be short.
- It's very read-heavy: one link created, then clicked many times.

## 2. Estimates

| | Assumption | Result |
| --- | --- | --- |
| New links | 100 million / month | ≈ 40 writes/s on average |
| Redirects | 100 : 1 read/write | ≈ 4,000 reads/s average, ~10,000 at peak |
| Storage | 500 bytes per link × 100M × 12 × 5 years | ≈ 3 TB |
| Code length | 6B links in 5 years; 62⁶ ≈ 57 billion | **6–7 base62 characters** is plenty |

Writes are tiny. **Reads** and **availability** are the real problem.

## 3. API

```http
POST /v1/links          { "url": "https://…", "alias": "biryani"? }  → 201 { "code": "q0U" }
GET  /{code}            → 302 Location: https://…   (or 404)
GET  /v1/links/{code}   → { "url": …, "clicks": 1234 }
```

:::info 301 or 302?
**301 (permanent)**: browsers cache the redirect and skip you next time. That's fast and cheap, but you lose click analytics. **302 (temporary)**: every click comes through you. Choose 302 if analytics matter, 301 if they don't.
:::

## 4. Data model

```text
links(code PK, long_url, created_at, owner_id, expires_at)
```

A primary-key lookup by `code`, with no joins. Postgres works well at this size (and a key-value store like DynamoDB fits too). The main thing is the cache in front of it.

## 5. Generating unique codes

| Approach | Pros | Cons |
| --- | --- | --- |
| Hash the URL (MD5 → first 7 chars) | Same URL gives the same code | **Collisions** must be detected and retried |
| Random 7 characters | Simple; codes can't be guessed | Collisions are possible: check, then insert |
| **Counter → base62** | Unique by construction; short | Codes are guessable (`q0U`, `q0V`…); the counter must be distributed |

A counter is the classic choice. To avoid one global counter becoming a bottleneck, give each server a **block of ids** (server A gets 1–1,000,000, server B the next million), or use a Snowflake-style ID generator (Course 2).

**Base62** writes a number with `0-9`, `a-z`, `A-Z`: `100000` → `q0U`. Seven characters cover 3.5 trillion ids.

:::warning Custom aliases can collide with generated codes
If someone reserves the alias `q0W` and the counter later produces `q0W`, two URLs share one code. Check whether a generated code is already taken (and skip it), or keep aliases in a separate namespace.
:::

## 6. High-level design

```text
 browser ─► CDN/edge ─► LB ─► redirect service ─► Redis (code → URL)  ~99% hit
                                     │ miss
                                     ▼
                              Postgres (primary + replicas)
 creator ─► LB ─► link service ─► id-block allocator ─► Postgres
 redirects ─► queue (click events) ─► analytics workers ─► ClickHouse
```

- The **redirect path** is the hot path: Redis cache-aside, read replicas behind it, and possibly edge caching for the most popular codes.
- **Click counting** must not slow redirects: publish an event and count asynchronously.
- **Idempotent creates**: shortening the same URL for the same user again returns the existing code.

## 7. Bottlenecks and failures

| Scenario | Answer |
| --- | --- |
| One link goes viral (a hot key) | Edge/CDN cache, in-process caches, replicated hot keys |
| Redis dies | Fall back to the database replicas; warm the cache back up |
| Database primary dies | Failover; redirects keep working from replicas and cache (creates pause briefly) |
| Abuse: spam and phishing links | Rate limits per user, a malicious-URL check (Bloom filter + list), reporting |
| 10× growth | More redirect servers (stateless), more replicas; shard `links` by code if writes grow |

## In the capstone lab

You'll build the core: base62 encode/decode, idempotent shortening from a counter, 302 redirects with click counts, and custom aliases that never collide with generated codes. Hidden tests cover the edge cases, so a pass is server-verified.
