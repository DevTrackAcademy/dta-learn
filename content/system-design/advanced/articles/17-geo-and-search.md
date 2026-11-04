"Find riders within 2 km" and "biryani near me, open now" sound like database queries. At 160,000 riders sending GPS every 4 seconds (~40,000 updates/s), they're system design problems.

::video[Geo-Indexing and Search Pipelines]()

## Why plain SQL struggles

`WHERE distance(rider, restaurant) < 2` computes the distance to **every** rider, on every query. An index on latitude alone finds a horizontal stripe of the whole country. You need an index that groups **nearby points together**.

## Cells: geohash, H3, S2

Cut the map into cells and give each one an id:

| Scheme | Shape | Notes |
| --- | --- | --- |
| **Geohash** | Rectangles; a string where a shared prefix ≈ nearby (`tepg…`) | Simple; works in any key-value store; cells distort near the poles |
| **H3** (Uber) | Hexagons, in 16 resolutions | Every neighbour is the same distance away; great for ETAs and surge pricing |
| **S2** (Google) | Squares projected on a cube | Used by Google Maps and MongoDB |
| **Quadtree / R-tree** | Adaptive tree | PostGIS (R-tree via GiST); dense areas split further |

### The query: own cell + neighbours, then filter

A point near a cell's edge has close neighbours **across** the border. So search the point's cell **and its 8 neighbours** (6 for hexagons), then filter by real distance. Try it, including "only my cell" near a border:

::interactive[sd-geohash]{"width":"wide","props":{"mode":"one"},"title":"Grid cells for nearby search","caption":"Click near a cell corner in \"only my cell\" mode to see what gets missed."}

Choose a cell size about the size of your typical search radius, so 9 cells always cover it.

### Live locations at 40,000 updates/s

- Store only the **latest** position: Redis `GEOADD` (a geohash inside a sorted set), or a `cell → set of rider ids` map with a short TTL (60 s), so riders who go offline disappear.
- Don't write every GPS ping to Postgres. Send the stream to Kafka for analytics and history.
- Drop **out-of-order** updates: keep a timestamp per rider and ignore anything older.

## Search pipelines

```text
Postgres ──CDC (Debezium)──► Kafka ──► indexer ──► Elasticsearch ──► search API
                                                      ▲
             periodic full reindex into a NEW index, then swap the alias ──┘
```

- **CDC, not dual writes**, keeps the index in sync with the source of truth.
- **Alias swap** reindexes with zero downtime: build `restaurants_v8`, then point the `restaurants` alias at it in one step.
- **Ranking** combines text relevance, distance, rating, open-now and personalisation; geo filters run inside the search engine.
- **Verify before acting**: search may be seconds stale, so check "open now" in the database at order time.

## Typeahead at scale

At 10,000 QPS, precompute instead of searching live: a nightly or hourly job builds **prefix → top 10 suggestions** from query logs; serve it from Redis or memory, with per-prefix caching at the CDN; the browser debounces about 150 ms. Fold in trending terms with a short-window stream job.

## In the next lab

You'll index riders by grid cell (keeping each rider in exactly one cell as they move), answer "nearby" by searching 9 cells and filtering by real distance, then build a Bloom filter.
