A queue hands each message to one worker and forgets it. A **log** (Kafka, Kinesis, Redpanda, Pulsar) keeps every event, in order, for days, and lets any number of independent consumers read it at their own pace, or **replay** it from the beginning. That makes it the backbone of event-driven systems.

::video[Streams and Event-Driven Systems]()

## The model

```text
topic "order-events" (partitioned by order id, retained 7 days)

 P0: [o101:placed][o104:placed][o101:paid][o101:accepted] ...  → offsets 0,1,2,3…
 P1: [o102:placed][o102:paid][o105:placed] ...
 P2: [o103:placed][o103:paid] ...

 consumer group "notifications": C0 ← P0,  C1 ← P1,  C2 ← P2   (each tracks its offsets)
 consumer group "analytics":     A0 ← P0, P1, P2               (independent, own offsets)
```

- A **topic** is split into **partitions**: ordered, append-only logs.
- A producer picks the partition from the message **key**: `partition = hash(key) % P`. All events with the same key go to one partition, **in order**.
- A **consumer group** shares the work: each partition is read by **exactly one** consumer in the group.
- Consumers **commit offsets** ("I've processed up to 812"). After a crash, they resume from the last committed offset, which means some events are reprocessed. At-least-once again.

Explore it: change partitions and consumers, and try a hot key.

::interactive[sd-partitions]{"width":"wide","title":"Partitions and consumer groups","caption":"Add more consumers than partitions. Then turn on the hot key and try to fix it by adding consumers."}

## The rules that follow

| Rule | Consequence |
| --- | --- |
| Ordering is per partition only | Key by the entity whose events must stay ordered (order id, user id, conversation id) |
| One consumer per partition per group | **Parallelism is capped by the partition count**: 6 partitions → at most 6 busy consumers |
| Partition count is hard to change later | Changing it re-maps keys (the `% P` problem), so plan for ~2–3 years of growth |
| A hot key lives on one partition | One consumer handles it; split the key or give it its own topic |

## Delivery semantics in practice

1. Process the event (idempotently).
2. Then commit the offset.

Crash between 1 and 2 → the event is processed again → idempotency makes it harmless. Committing **before** processing risks losing events on a crash.

## Lag and back-pressure

**Consumer lag** is how far behind a group is (latest offset minus committed offset). It's *the* health metric for a stream:

- Alert on lag in **time** ("notifications are 2 minutes behind"), not just in messages.
- Scale consumers up to the partition count; beyond that, add partitions or make processing faster (batching, async I/O).
- Slow consumers don't hurt producers: the log just grows. That's the decoupling you wanted. But retention is finite, so a consumer that falls more than 7 days behind **loses data**.

## Stream processing

Frameworks like **Flink**, **Kafka Streams** and **Spark Structured Streaming** compute over streams continuously: orders per minute by city, fraud scores, ETAs. Watch for:

- **Windows**: tumbling (fixed minutes), sliding, session.
- **Event time vs processing time**: late events (a phone that was offline) belong to the window when they *happened*; **watermarks** decide how long to wait for them.
- **State**: kept locally with checkpoints, so a crash restores it.

## Kafka, RabbitMQ or SQS?

| Need | Choose |
| --- | --- |
| Replay, many independent consumers, ordered event history, high throughput | Kafka / Redpanda / Kinesis |
| Task queues with routing, priorities, per-message acks, modest scale | RabbitMQ |
| Simple managed job queue on AWS, zero operations | SQS (FIFO queues when you need order per group) |

## In the next lab

You'll build a news feed two ways: fan-out on write, then the celebrity hybrid that pulls high-follower accounts at read time. The next article covers both, plus CQRS and event sourcing.
