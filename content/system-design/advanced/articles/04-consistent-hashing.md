You have a cache cluster of 4 nodes, and `node = hash(key) % 4` decides where each key lives. Traffic grows, you add a fifth node, and the formula becomes `% 5`. Almost every key now maps to a different node: **~80% of the cache is a miss at once**, and the database falls over. Consistent hashing exists to prevent exactly this.

::video[Partitioning and Consistent Hashing]()

## The ring

Hash both **nodes** and **keys** onto the same circle of 2³² positions. A key belongs to the **first node clockwise** from it.

```text
            0 / 2³²
              │
      n3 ●────┼────● n1          key k1 → walk clockwise → n1
         ╲    │    ╱             key k2 → walk clockwise → n2
          ╲   │   ╱
     k2 ●  ╲  │  ╱  ● k1         add n4 between n3 and n1:
            ╲ │ ╱                 only keys on that arc move (to n4)
       n2 ●──────
```

- **Add a node** and it takes over keys from **one** neighbour: about **1/N** of all keys move.
- **Remove a node** and its keys move to the next node clockwise. Nothing else changes.

Compare the two schemes below: add a node with `hash % N`, then with the ring.

::interactive[sd-hash-ring]{"width":"wide","title":"Hash ring","caption":"Add a 5th node in both modes and compare \"moved\". Then try 1 virtual node vs 150."}

## Virtual nodes

With one point per server, the arcs between points are random sizes, so one server can own several times as many keys as another. **Virtual nodes** give each server many points (`n1#0 … n1#149`), and the shares average out.

| Points per server | Typical busiest/quietest ratio |
| --- | --- |
| 1 | 3–20× (very uneven) |
| 10 | ~2× |
| 100–200 | ~1.2–1.3× |

Virtual nodes also let a bigger server take more points (**weights**), and spread a removed server's keys over *many* nodes instead of dumping them all on one neighbour.

## Where it's used

- **Distributed caches**: client-side Memcached/Redis sharding.
- **Databases**: Cassandra, DynamoDB and Riak place partitions on a ring.
- **Load balancers**: Envoy's ring-hash and Maglev for sticky-by-key routing.
- **CDNs**: choosing which edge server caches an object.

:::tip Rendezvous hashing
An alternative with the same "only 1/N moves" property: for each key, compute `hash(key, node)` for every node and pick the highest. It's simpler, with no ring to maintain, but O(N) per lookup, so it's best for small clusters.
:::

## What it doesn't solve

Consistent hashing spreads **keys** evenly, not **load**. One celebrity key still lands on one node. Hot keys need their own fixes: replication, a local cache in front, or splitting the key. That's the next article.

## In the next lab

You'll build a ring with `bisect`, add virtual nodes, and measure for yourself how many keys move when a node joins, with modulo against the ring.
