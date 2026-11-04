Some questions don't need exact answers, just very good ones from very little memory. **Probabilistic data structures** trade a small, known error for huge savings, and interviewers love them because they show you know when exactness isn't worth paying for.

## Bloom filter: "definitely not" or "maybe"

A bit array of `m` bits and `k` hash functions:

- **Add** an item: set the bits at its `k` hashed positions.
- **Check** an item: if any of its `k` bits is 0, it's **definitely not** in the set. If all are 1, it's **probably** in the set.

```text
add "a.com": h1=3, h2=7, h3=12 → set bits 3, 7, 12
check "b.com": h1=3, h2=9, h3=12 → bit 9 is 0 → definitely NOT seen
check "c.com": h1=7, h2=3, h3=12 → all set (by other items) → "maybe": a false positive
```

| Property | Value |
| --- | --- |
| False negatives | **Never** |
| False positives | Tunable: ~1% with ~10 bits per item and 7 hashes |
| Memory | 1 billion URLs at 1% ≈ 1.2 GB (vs ~100 GB to store them) |
| Deletes | Not supported (use a counting Bloom filter or a cuckoo filter) |

**Uses:** a web crawler skipping already-seen URLs; checking a password against a breach list; LSM-tree databases (Cassandra, RocksDB) skipping files that can't contain a key; cache penetration protection (block lookups for ids that don't exist).

## HyperLogLog: counting distinct things

"How many **unique** users visited today?" Exact counting needs a set of every id: gigabytes. **HyperLogLog** estimates cardinality within ~**0.8%** using about **12 KB**, whether the true count is a thousand or a billion. HLLs **merge**: union the per-hour sketches to get the daily count.

Redis has it built in: `PFADD visitors:2026-11-04 user_123`, `PFCOUNT visitors:2026-11-04`.

## Count-min sketch: how often?

Estimates the **frequency** of items in a stream ("how many times was this hashtag used?") in fixed memory. It can **over**-count, never under-count. Combined with a small heap, it gives **top-K / heavy hitters**: trending searches, hot keys, abusive IPs.

## Choosing

| Question | Structure | Error |
| --- | --- | --- |
| Have I seen this before? | Bloom filter | False positives only |
| How many distinct? | HyperLogLog | ±~1% |
| How many times? Top K? | Count-min sketch (+ heap) | Overestimates |
| Exact membership in a small set | A hash set | None, but memory grows with the data |

:::tip Say the error out loud
"A Bloom filter with a 1% false-positive rate: a 'maybe' triggers a real database check, so correctness doesn't depend on the filter; it just removes 99% of unnecessary lookups."
:::

## In the next lab

After the geo index, you'll implement a Bloom filter's add and check over `k` hashes, and see false positives appear as the filter fills up.
