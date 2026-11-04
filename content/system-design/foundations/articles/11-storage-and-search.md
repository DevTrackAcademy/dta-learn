Two kinds of data don't fit well in your main database: **big files** (photos, videos, PDFs) and **text you search** ("biryani near me"). Both have standard designs.

::video[Storage and Search]()

## Think of it like a warehouse with an index-card box

Big items go to a **warehouse** (object storage). Your database keeps only a slip of paper saying where each one is. The **index at the back of a book** lists every word and the pages it appears on. That's a search index.

## Files: object storage

| Kind | Examples | Use for |
| --- | --- | --- |
| **Object storage** | S3, Cloudflare R2, GCS, MinIO | Files of any size, accessed whole over HTTP: photos, videos, backups |
| **Block storage** | EBS, persistent disks | A server's or database's disk |
| **File storage** | EFS, NFS | Shared folders mounted by several servers |

Don't store images in the database: they bloat backups, waste the buffer cache and make replicas slow. Store the **file in object storage** and the **key** (`menus/42/biryani.webp`) in the database.

### Uploads with presigned URLs

```text
 1. app ──► API: "I want to upload biryani.webp"
 2. API ──► app: a presigned URL (valid 5 min, PUT only, this key only)
 3. app ──► S3: PUT the bytes directly        ← your servers never touch the file
 4. S3 ──► event ──► worker: resize, convert to WebP, scan
 5. users ◄── CDN ◄── S3: served from the edge
```

Presigned URLs keep large uploads off your app servers, and the URL itself is the permission: short-lived and scoped to one key.

| Problem | Fix |
| --- | --- |
| Big uploads choke app servers | Presigned URLs; multipart, resumable uploads (5–100 MB parts) |
| Huge bandwidth bills | CDN in front; resize images; modern formats (WebP/AVIF); long cache headers |
| Private files leak | Private buckets; short-lived signed URLs; audit bucket policies |
| Old files cost too much | Lifecycle rules: Standard → Infrequent Access → Glacier |

## Search: the inverted index

`LIKE '%biryani%'` scans every row and can't rank results. A search engine builds an **inverted index**: for each word, the list of documents that contain it.

```text
"biryani"   → [restaurant 12, 48, 301]
"chicken"   → [12, 77, 301, 455]
"hyderabad" → [12, 48, 990]
query "chicken biryani" → intersect → [12, 301], then rank by relevance and distance
```

| Option | When |
| --- | --- |
| **Postgres full-text search** (`tsvector`, `pg_trgm`) | Small or medium data; you want one less system |
| **Elasticsearch / OpenSearch** | Large data, complex ranking, facets, logs |
| **Hosted** (Algolia, Typesense, Meilisearch) | Fast to ship, typo tolerance built in |
| **Vector search** (pgvector) | "Meaning" search: "something spicy and cheap" |

### Keeping the index in sync

The database is the source of truth; the index is a copy. Don't write to both from your app (**dual writes**): if one write fails, they drift apart. Instead, stream changes out of the database (**change data capture**, for example Debezium → Kafka → indexer).

:::warning Don't trust the index for final decisions
The index lags behind the database. Search can show a restaurant that closed a minute ago, so check the live "open" flag in the database before accepting an order.
:::

## Typeahead

Suggestions while typing are a search per keystroke, so they need to be cheap:

- **Debounce**: wait ~150 ms after the last keystroke before searching.
- **Cache per prefix**: popular prefixes ("bir", "piz") are asked millions of times. Cache in the browser, at the CDN and in Redis.
- **Precompute** the top suggestions per prefix offline (a trie, or a prefix → top-10 table) instead of ranking live.

## In the next lab

You'll build a search-as-you-type box against an API that counts every call. Render the results, debounce the keystrokes, then cache prefixes. The checks count your API calls.

## Say this in the interview

> "Images go to S3 through presigned URLs and are served by the CDN; the database stores only keys. Search runs on Elasticsearch, fed by change data capture from Postgres rather than dual writes, and we verify availability against the database at order time."
