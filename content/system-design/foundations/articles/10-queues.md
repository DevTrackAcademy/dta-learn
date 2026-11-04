When a customer places an order, a lot has to happen: send a receipt, notify the restaurant, update analytics, award loyalty points. If the order request waits for all of it, it's slow, and one slow email provider can make ordering fail. A **queue** lets you do the work *later, reliably*.

::video[Queues: Do It Later, Do It Reliably]()

## Think of it like the ticket rail in a restaurant kitchen

Waiters clip order tickets to a rail; cooks pull them at their own pace. During a rush the tickets wait instead of being dropped, and adding a cook drains the rail faster.

## The pattern

```text
 order-service ──► [ queue: order-placed ] ──► email workers
   (producer)       msg msg msg msg msg  ──► analytics workers
        │                                     │
        └ returns 201 immediately             └ failed 3×? ──► dead-letter queue
```

- The request does only what *must* be synchronous (save the order, take payment) and returns.
- Everything else becomes a **message**. Workers (consumers) process messages in the background.
- A **spike** becomes a longer queue, not an outage, and workers scale on queue depth.

Try it: a dinner rush of 600 orders lands on a steady stream. Change the number of workers, then add a poison message.

::interactive[sd-queue]{"width":"wide","title":"Queue and workers","caption":"Watch the oldest message's age: that's the delay users feel. Then add a poison message without a dead-letter queue."}

## Queue, pub/sub or log?

| Kind | Each message goes to | Kept after reading? | Examples | Use for |
| --- | --- | --- | --- | --- |
| **Work queue** | **One** worker | No, deleted on acknowledgement | SQS, RabbitMQ, BullMQ, Celery | Jobs: send email, resize image |
| **Pub/sub** | **Every** subscriber | No | SNS, Google Pub/Sub, Redis pub/sub | Fan-out notifications |
| **Log / stream** | Every **consumer group**, which can replay | Yes, for days | Kafka, Kinesis, Redpanda | Event streams, analytics, rebuilding state |

## Delivery guarantees

| Guarantee | Meaning | Reality |
| --- | --- | --- |
| At most once | Might be lost, never duplicated | Fire and forget |
| **At least once** | Never lost, **might be duplicated** | The practical default |
| Exactly once | Neither | Only within narrow limits; don't build on it |

Why duplicates? A worker sends the email, then crashes **before acknowledging** the message. The queue can't tell that the work was done, so it delivers the message again. The fix isn't a better queue; it's an **idempotent consumer**:

```python
def handle(msg):
    if already_processed(msg.id):     # a processed-IDs table, or a unique constraint
        return                        # duplicate: do nothing
    send_receipt(msg.order_id)
    mark_processed(msg.id)
    ack(msg)                          # acknowledge only after success
```

## What breaks

| Failure | Fix |
| --- | --- |
| A worker crashes mid-job | Acknowledge only after success; a visibility timeout returns the message to the queue |
| Duplicates | Idempotent consumers: dedupe table, upserts, unique constraints |
| A **poison message** fails forever and blocks a worker | Retry with backoff a few times, then move it to a **dead-letter queue (DLQ)** and alert |
| The DB commit succeeds but publishing the event fails | The **transactional outbox** (Course 2) |
| Consumers fall behind (**lag**) | Monitor queue depth and message age; autoscale workers |
| Producers flood the system | Bounded queues, rate limits, back-pressure |

:::info Ordering
A work queue with many workers processes messages roughly, not strictly, in order. If order matters per entity (the events of one order), use a log like Kafka with the entity id as the key, so all of its events go to one partition. Course 2 goes deep on this.
:::

## In the next lab

You'll write a worker that skips duplicate deliveries, retries transient failures up to three times, and dead-letters poison messages, without ever sending a customer two receipts.

## Say this in the interview

> "Order creation stays synchronous; everything after it is async through a queue. Consumers are idempotent because delivery is at-least-once, failed messages retry with backoff and go to a DLQ after three tries, and we alert on queue age."
