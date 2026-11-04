The fastest database query is the one you don't make. A **cache** keeps a copy of frequently read data somewhere much faster than the database. Done right, it cuts latency and database load by an order of magnitude. Done wrong, it serves stale prices.

::video[Caching and CDNs]()

## Think of it like a kitchen counter

You keep everyday spices on the counter instead of walking to the storeroom each time. You refill them when they run out, and throw them out when they go stale.

## Cache-aside (lazy loading)

```text
 read(key):
   value = cache.get(key)            ~1 ms
   if value is missing:              (a "miss")
       value = db.query(key)         ~10–50 ms
       cache.set(key, value, ttl=10 min)
   return value

 write(key, value):
   db.update(key, value)
   cache.delete(key)                 ← the next read reloads it
```

With a **95% hit rate**, only 1 read in 20 reaches the database: about **20× fewer database reads**, and typical latency drops from ~30 ms to ~1 ms. The price is that cached data can be **stale** for up to the TTL, unless you invalidate it on writes.

## Where caches live

```text
browser cache → CDN edge → API gateway / reverse proxy → app cache (Redis) → database buffer pool
```

The closer to the user, the cheaper the hit, but the harder it is to invalidate. **Never cache** personal or money-critical data in shared layers: checkout prices, balances, or another user's profile.

Run the simulator below: 20 menu items, a few very popular. Tune the cache size and TTL, and switch delete-on-write on and off.

::interactive[sd-cache-aside]{"width":"wide","title":"Cache-aside simulator","caption":"Turn off \"delete the cache key\" and watch stale prices appear. Then find the smallest cache that still gets a high hit rate."}

## Write strategies

| Strategy | How | Use when |
| --- | --- | --- |
| **Cache-aside** | App reads the cache, loads from the DB on a miss, **deletes** the key on write | The default for read-heavy data |
| **Read-through** | A cache library loads from the DB on a miss | You want simpler app code |
| **Write-through** | Write the cache and the DB together | Data is read right after it's written; writes get slower |
| **Write-back** | Write the cache now, flush to the DB later | Counters and likes; you can lose data in a crash |
| **Write-around** | Write only the DB | Data that's rarely re-read |

:::tip Why delete instead of update?
If two writers update the cache at the same time, the older value can win the race and stay there. Deleting the key means the next read loads the truth from the database.
:::

## Eviction and TTL

A cache is smaller than the database, so something has to go:

- **LRU** (least recently used): the default. Evict what hasn't been read for the longest.
- **LFU** (least frequently used): better when popularity is stable.
- **TTL** on every key: a safety net, so even a forgotten invalidation is fixed eventually.

**Sizing with the 80/20 rule:** 10 million products × 2 KB = 20 GB, but the hot 20% is about 4 GB. One 8–16 GB Redis instance with a replica is enough.

## What breaks

| Failure | What happens | Fix |
| --- | --- | --- |
| **Stale data** | Users see the old price | Delete on write; short TTLs; invalidate on change events |
| **Stampede** | A hot key expires and 1,000 requests hit the DB at once | One request rebuilds (a lock or single-flight); refresh before expiry; add random jitter to TTLs |
| **Hot key** | One key gets so many reads that one Redis node melts | Replicate the key (`menu:42#1..#10`); an in-process cache in front |
| **Penetration** | Lookups for IDs that don't exist always miss | Cache "not found" briefly; a Bloom filter |
| **Cold cache after a restart** | The database is flooded | Replicas and failover; warm up; throttle |

## CDNs: caches at the edge

A **CDN** (Cloudflare, CloudFront, Akamai, Fastly) caches static files in hundreds of locations near users. Use **hashed filenames** (`app.3f9a1c.js`) with long cache headers, so a new deploy gets a new URL instead of waiting for caches to expire.

## In the next lab

You'll build a cache-aside LRU cache with TTLs and invalidation on write. A stats line counts hits, misses and database reads.

## Say this in the interview

> "Cache-aside in Redis for menus with a 10-minute TTL plus jitter, deleting the key on every update. I'd expect a 95%+ hit rate given the skew, which takes ~20× load off the database. We never cache checkout prices, and a lock on rebuild prevents stampedes on hot keys."
