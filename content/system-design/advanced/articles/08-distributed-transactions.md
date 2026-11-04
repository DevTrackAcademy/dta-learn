Placing a food order touches four services: orders, payments, restaurants and dispatch. Each has its own database. There's no single transaction that covers all four, so how do you avoid the worst outcome: **the customer paid, and no order exists**?

::video[Distributed Transactions: 2PC, Sagas and the Outbox]()

## Two-phase commit (2PC)

A coordinator asks every participant to **prepare** (lock and promise), then tells them all to **commit**.

```text
coordinator: PREPARE ──► orders ✓  payments ✓  restaurant ✓
coordinator: COMMIT  ──► all commit
```

| Strength | Weakness |
| --- | --- |
| Atomic across participants | **Blocking**: if the coordinator dies after prepare, participants hold locks and wait |
| Familiar ACID semantics | Every participant must support it (XA); slow (multiple round trips, locks held) |
| | Couples services' availability: one slow participant stalls everyone |

2PC lives *inside* distributed databases (Spanner, CockroachDB). Between microservices owned by different teams, it's rarely used.

## Sagas: local transactions + compensations

A **saga** splits the work into local transactions, each with a **compensating** action that semantically undoes it. If step *k* fails, run the compensations for steps *k−1 … 1*, newest first.

::interactive[sd-saga]{"width":"wide","title":"Saga with compensations","caption":"Make each step fail in turn. Which compensations run, and in what order?"}

| Step | Action | Compensation |
| --- | --- | --- |
| 1 | Create order (PENDING) | Cancel order |
| 2 | Charge ₹349 | **Refund** ₹349 |
| 3 | Restaurant accepts (3-min timer) | Tell the restaurant to drop it |
| 4 | Assign rider | (last step: nothing to undo after it) |

Things to get right:

- **Compensations are business actions**, not rollbacks: a refund is a new transaction, and it shows on the statement.
- **Every step and compensation must be idempotent**, because they will be retried.
- **Retry transient failures before compensating.** A timeout isn't a "no".
- Sagas are **not isolated**: others can see the PENDING order mid-saga. Use states (PENDING → CONFIRMED) and design for it.

### Orchestration or choreography?

| | Orchestration | Choreography |
| --- | --- | --- |
| How | A central orchestrator calls each step | Each service reacts to the previous service's events |
| Visibility | One place shows the whole flow | The flow is spread across services |
| Coupling | The orchestrator knows every step | Services only know events |
| Tools | Temporal, AWS Step Functions, Camunda | Kafka events + consumers |
| Best for | Complex flows with timers and compensations (orders, payments) | Simple, linear reactions |

## The dual-write problem and the outbox

The order service must save the order **and** publish `OrderPlaced`. Do both, and a crash between them leaves one done and the other not:

```text
db.insert(order) ✓  ── crash ──  kafka.publish(OrderPlaced) ✗   → nobody hears about the order
```

The **transactional outbox** puts the event in the **same database transaction**:

```sql
BEGIN;
  INSERT INTO orders (...) VALUES (...);
  INSERT INTO outbox (id, topic, payload) VALUES (uuid, 'order-events', '{...}');
COMMIT;
-- a relay (poller or CDC such as Debezium) publishes outbox rows to Kafka,
-- then marks them sent. At-least-once, so consumers stay idempotent.
```

Both happen, or neither does. This is the standard answer to "the DB commit succeeded but publishing failed".

## In the next lab

You'll write an orchestrator for the four-step order saga: compensate in reverse order on failure, retry transient errors first, and make a duplicate run move no money.

## Say this in the interview

> "An orchestrated saga in Temporal: create order, charge, wait for the restaurant with a 3-minute timer, assign a rider. Each step has an idempotent compensation (refund, cancel). Every service publishes its events through a transactional outbox, so a state change and its event can't diverge. No 2PC across services."
