"SQL or NoSQL?" is the wrong first question. The right one is: **what are the access patterns?** Which queries run most, how much data is there, how fast does it grow, and what must never be wrong?

::video[Databases: Choosing and Scaling]()

## Think of it like a library

The **catalogue** is an index: it finds a book without walking every shelf. **Photocopies** of the catalogue in other rooms are replicas. **Branches** split by the author's surname are shards.

## The main families

| Type | Examples | Great at | Typical use |
| --- | --- | --- | --- |
| **Relational (SQL)** | PostgreSQL, MySQL, Aurora | Transactions, joins, constraints | Orders, payments, users, inventory |
| **Key-value** | Redis, DynamoDB, etcd | Very fast lookups by key | Sessions, carts, feature flags, config |
| **Document** | MongoDB, Firestore | Flexible, nested records | Catalogues, user profiles, content |
| **Wide-column** | Cassandra, ScyllaDB, Bigtable | Huge write volumes, time-ordered data | Messages, activity history, IoT |
| **Graph** | Neo4j, Neptune | Relationships many hops deep | Social graphs, fraud rings |
| **Time-series** | TimescaleDB, InfluxDB, Prometheus | Metrics over time | Monitoring, sensor data |
| **Search** | Elasticsearch, OpenSearch, Typesense | Full-text search, ranking | Product and log search |
| **Vector** | pgvector, Pinecone, Qdrant | Similarity search on embeddings | Semantic search, RAG |

:::tip Default to Postgres
For most products, a relational database is the right first choice: transactions, constraints and flexible queries, plus JSON columns when you need them. Add a specialised store when a real access pattern demands it, not because the design looks more impressive.
:::

## ACID in one table

| Letter | Promise | Without it |
| --- | --- | --- |
| **Atomicity** | All of a transaction happens, or none of it | Money leaves one account and never arrives |
| **Consistency** | Constraints always hold | Two users get the same seat |
| **Isolation** | Concurrent transactions don't see each other's half-done work | You read a total that is mid-update |
| **Durability** | Committed data survives a crash | A confirmed order vanishes after a restart |

## Choosing for a real product

| Data | Access pattern | Choice |
| --- | --- | --- |
| Orders and payments | Transactions, must never be wrong | PostgreSQL |
| Menus | Read-heavy, rarely change | PostgreSQL + Redis cache + CDN for images |
| Rider locations | 40,000 updates/s, only the latest matters | Redis (GEO commands) |
| Restaurant search | Text + filters + ranking | Elasticsearch, fed from Postgres |
| Analytics | Big scans over months of events | A column store (ClickHouse, BigQuery) |
| Chat history | Huge, append-only, read by conversation | Cassandra, partitioned by conversation |

This is **polyglot persistence**: each store chosen for its access pattern. Every extra store is one more thing to run, back up and keep in sync, so add them deliberately.

## SQL or NoSQL for a URL shortener?

The data is a simple key → URL mapping, read about 100× more than written, with no joins. A key-value store fits naturally, but so does a single Postgres table with a primary-key index plus a cache. Either is a good answer **if you say why**. The interviewer is grading the reasoning.

## In the next article

Once you've chosen a database, how do you make it handle 10× more traffic? Indexes, replicas, and eventually shards.
