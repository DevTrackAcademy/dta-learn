Two people click the last seat at the same moment. Both see it free, both pay, one seat. Whether that happens depends on **isolation levels** and **locking**, the concurrency control that most "it works on my machine" designs skip.

## Isolation levels and the anomalies they prevent

| Anomaly | What happens |
| --- | --- |
| **Dirty read** | You read another transaction's uncommitted change, which is then rolled back |
| **Non-repeatable read** | You read a row twice in one transaction and get different values |
| **Phantom read** | You run the same query twice and new rows appear |
| **Lost update** | Two read-modify-write cycles overlap; one update overwrites the other |
| **Write skew** | Two transactions each check a condition, then write different rows, together breaking the rule ("at least one doctor on call") |

| Level | Prevents | Default in |
| --- | --- | --- |
| Read uncommitted | Nothing much | Rarely used |
| **Read committed** | Dirty reads | **PostgreSQL, Oracle, SQL Server** |
| **Repeatable read** / snapshot | + non-repeatable reads (+ phantoms in Postgres) | **MySQL InnoDB** |
| **Serializable** | Everything, including write skew | Opt-in; costs aborts and retries |

:::warning Read committed doesn't stop lost updates
`SELECT stock` → compute → `UPDATE stock = 9` in two concurrent transactions loses one decrement under the default level. Use an atomic update (`SET stock = stock - 1 WHERE stock > 0`), a row lock, or optimistic concurrency.
:::

## Pessimistic vs optimistic locking

| | Pessimistic | Optimistic |
| --- | --- | --- |
| How | `SELECT … FOR UPDATE` locks the row until commit | Read a `version`; `UPDATE … WHERE id = ? AND version = ?`; 0 rows → conflict, retry |
| Best when | Conflicts are common; short transactions | Conflicts are rare; read-heavy |
| Risk | Lock waits, deadlocks | Retry storms under heavy contention |

## Double booking: the standard design

```sql
-- 1. Hold: atomically claim a free (or expired) seat for 5 minutes
UPDATE seats
SET    state = 'held', holder = :user, hold_until = now() + interval '5 minutes'
WHERE  id = :seat AND (state = 'free' OR (state = 'held' AND hold_until < now()));
-- 1 row updated → you have it; 0 rows → taken

-- 2. Pay: confirm only a hold you still own
UPDATE seats SET state = 'sold'
WHERE  id = :seat AND holder = :user AND state = 'held' AND hold_until >= now();
```

Plus: a **unique constraint** on `(show_id, seat_id)` in the bookings table as the last line of defence, **idempotency keys** on payment, and a sweeper (or lazy expiry) for abandoned holds. For flash sales, a queue or a Redis "waiting room" in front protects the database from 100× traffic.

## Storage engines: B-tree vs LSM-tree

| | B-tree (Postgres, MySQL) | LSM-tree (Cassandra, RocksDB, ScyllaDB) |
| --- | --- | --- |
| Writes | Update pages in place | Append to memory, flush sorted files, compact later |
| Best at | Reads, range scans, transactions | Very high write throughput |
| Costs | Write amplification from random I/O | Read amplification (check several files; Bloom filters help); compaction load |

## In the next lab

You'll build seat holds that expire, payments that only confirm a valid hold, and idempotent payment retries, then replay race conditions and network retries against them.

## Say this in the interview

> "Seat holds use a conditional UPDATE, so exactly one request wins without long-held locks. Holds expire after five minutes, payment confirms only a hold you still own, and payment calls carry idempotency keys. A unique constraint on (show, seat) is the final guard. For the flash sale, a virtual waiting room meters users in."
