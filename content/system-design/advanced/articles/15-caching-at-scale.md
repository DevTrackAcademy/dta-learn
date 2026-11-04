At small scale, a cache is a performance boost. At large scale, the cache **is** the system: the database can no longer survive without it. That changes how you design for its failures.

::video[Data at Scale: Caches, Isolation and Double Booking]()

## Stampedes, properly fixed

When a hot key expires, thousands of requests miss at once and all hit the database. Layered fixes:

| Fix | How |
| --- | --- |
| **Single-flight / request coalescing** | Only one request per key rebuilds; the others wait for its result (in-process, or with a short Redis lock) |
| **Stale-while-revalidate** | Serve the slightly stale value while one background refresh runs |
| **Probabilistic early refresh** | Each read has a small, growing chance of refreshing *before* expiry, so hot keys never expire all at once |
| **TTL jitter** | `ttl = 600 ± random(60)`, so keys written together don't expire together |

## Hot keys

One key read 500,000 times a second will saturate one Redis shard, however good your hashing.

- **Local (in-process) cache** with a very short TTL (1–5 s) in front of Redis. This absorbs most of it.
- **Key replication**: write `menu:42#0 … #9`, read a random copy.
- **Edge caching** for public data (CDN with a short TTL).
- Detect hot keys (Redis `--hotkeys`, client-side sampling) before they melt a shard.

## Keeping caches consistent

| Approach | Staleness | Complexity |
| --- | --- | --- |
| TTL only | Up to the TTL | Lowest |
| Delete on write (cache-aside) | A small race window | Low |
| **CDC-driven invalidation** (DB changelog → delete keys) | Seconds; catches writes from every service and script | Medium |
| Versioned keys (`menu:42:v17`) | None for readers that know the version | Medium |
| Write-through with leases | Very low | Higher |

:::warning The delete-on-write race
Reader A misses and loads the **old** value from the DB. Writer B updates the DB and deletes the key. Reader A then **writes the old value** into the cache. Short TTLs bound the damage. Facebook's memcache paper solves it with **leases**: only the holder of a token issued at miss time may fill the key.
:::

## When the cache cluster fails

If the database can only take 10% of normal traffic, losing the cache is an outage. Plan for it:

- Replicas and automatic failover for the cache cluster (Redis Sentinel or Cluster, ElastiCache Multi-AZ).
- **Warm-up** before taking traffic (replay recent keys, or gradually shift traffic).
- **Throttle** misses to the database (a concurrency limit per key or per table) and **shed** low-priority reads.
- Never let a cold cache restart at peak time.

## CDN invalidation

- **Hashed filenames** for assets: never invalidate, just deploy new names.
- **Purge APIs** (by URL, or by **surrogate key/tag** such as `restaurant-42`) for content that changes.
- **Short TTL + stale-while-revalidate** for semi-dynamic pages.

## Say this in the interview

> "A two-tier cache: in-process with a 2-second TTL for the hottest keys, Redis cluster with replicas behind it. Single-flight rebuilds and jittered TTLs prevent stampedes. Invalidation is driven by CDC from Postgres, so writes from any service clear the cache. We've load-tested how much the database can take cold, and throttle misses to stay under it."
