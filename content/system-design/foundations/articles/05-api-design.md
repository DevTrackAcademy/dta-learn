An API is a promise to everyone who calls it. Good APIs are boring to use, safe to retry, and hard to misuse. This article covers the styles you'll choose between, and the three details interviewers love: status codes, pagination and idempotency.

## Which API style, when

| Style | Use it for | Example |
| --- | --- | --- |
| **REST** (JSON over HTTP) | Public APIs and CRUD; the default | `GET /v1/restaurants/42/menu` |
| **GraphQL** | Many screens that need different fields; mobile bandwidth | One query fetches a restaurant, its menu and its ratings |
| **gRPC** | Fast, typed calls between internal services (HTTP/2, binary Protobuf) | `order-service` → `pricing-service` |
| **WebSocket** | Two-way, long-lived connections | Chat, live rider tracking |
| **Server-Sent Events** | One-way server push over HTTP | Live scores, streaming an LLM's answer |
| **Long polling** | A fallback when WebSockets are blocked | Older corporate networks |
| **Webhooks** | One company notifying another of an event | Payment provider → `POST /webhooks/payments` |

## REST basics that matter

- **Nouns, not verbs:** `POST /v1/orders`, not `POST /createOrder`.
- **Version** the API (`/v1/` or a header), so you can change it without breaking old apps.
- **Use status codes correctly.** Clients and monitoring depend on them:

| Code | Meaning | When |
| --- | --- | --- |
| `200` / `201` | OK / Created | Success; `201` after creating a resource |
| `400` | Bad request | Invalid input |
| `401` | Unauthorized | Not logged in, or bad token: *who are you?* |
| `403` | Forbidden | Logged in, but not allowed: *you can't do that* |
| `404` | Not found | No such resource |
| `409` | Conflict | Duplicate, or the version changed underneath you |
| `429` | Too many requests | Rate limited; send `Retry-After` |
| `500` / `503` | Server error / unavailable | Your bug / overloaded or down |

## Pagination: offset vs cursor

**Offset** pagination (`?page=3` → `LIMIT 20 OFFSET 40`) is simple, but it has two problems:

1. **It shifts.** If 5 new posts arrive while you read page 1, page 2 starts 5 posts earlier, and you see duplicates.
2. **It gets slow.** `OFFSET 1000000` makes the database walk past a million rows.

**Cursor** (keyset) pagination says "give me the next 20 **after the last item I have**":

```sql
SELECT id, title, created_at
FROM posts
WHERE (created_at, id) < (:last_created_at, :last_id)   -- the cursor
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

It's stable when new rows arrive, and fast because it seeks straight to the cursor with an index. The `id` breaks ties between rows with the same timestamp.

:::warning Always include a tiebreaker
If two posts have the same `created_at`, `WHERE created_at < :cursor` skips one of them. Order by a unique column too, and compare both.
:::

## Idempotency: making retries safe

Networks fail *after* the server did the work: the order was created, but the response was lost. The app retries, and without protection the customer gets **two** orders and **two** charges.

An **idempotency key** fixes it. The client generates a unique key per action and sends it with every retry:

```http
POST /v1/orders
Idempotency-Key: 7f3a9c2e-1b4d-4e8a-9c0f-2a5b6c7d8e9f
```

The server stores the key with the response (for about 24 hours). A repeat of the same key gets **the original response** and does nothing new.

| Operation | Naturally idempotent? |
| --- | --- |
| `GET`, `PUT` (replace), `DELETE` | Yes: doing it twice has the same effect as once |
| `POST` (create), "add ₹100", "send email" | **No**: needs an idempotency key or a dedupe check |

## What breaks

| Problem | Fix |
| --- | --- |
| Retried payment charges twice | Idempotency keys, stored ~24 h |
| A mobile screen makes 30 calls | Backend-for-frontend or GraphQL to aggregate; HTTP/2 |
| Feeds show duplicates while scrolling | Cursor pagination |
| 1 million open WebSockets overwhelm app servers | Dedicated connection servers, pub/sub fan-out (Course 2) |

## In the next lab

You'll write both kinds of pagination in SQL against a feed where posts share timestamps. The cursor query has to get the tiebreaker right, and it runs against a hidden dataset too.

## Say this in the interview

> "REST for the public API with cursor pagination, gRPC between internal services, a WebSocket for live tracking, and every create endpoint takes an idempotency key so client retries are safe."
