Every API is public the moment it's on the internet. Security in system design comes down to three questions: **who are you** (authentication), **what may you do** (authorization), and **is the data protected** in transit and at rest?

::video[Security: Who Are You, and What May You Do?]()

## Think of it like an office building

Reception checks your ID and gives you a badge: **authentication**. The badge opens only certain floors: **authorization**. It expires at the end of the day: **token expiry**. Sensitive papers travel in locked bags: **encryption**.

## Authentication: sessions or tokens?

| | Server sessions | Signed tokens (JWT) |
| --- | --- | --- |
| What the client holds | A random session ID in a cookie | A signed token: `header.payload.signature` |
| Server-side state | Session store (Redis) | None. The signature proves it's genuine |
| Revoking access | Delete the session: instant | Hard until it expires |
| Best for | Web apps | APIs, mobile apps, service-to-service calls |

The common answer is a **hybrid**: a short-lived **access token** (~15 minutes) plus a long-lived **refresh token** that the server can revoke.

```text
JWT payload (base64, readable by anyone, NOT secret):
{ "sub": "user_123", "role": "customer", "exp": 1767225600 }
signature = HMAC-SHA256(secret, header + "." + payload)
```

Anyone can read the payload, but nobody can **change** it without the secret: editing `"role": "admin"` breaks the signature. Never put secrets in a JWT.

## Authorization: check it every time

```text
user ──► identity provider ──► token
user ──► API gateway: verify the signature and expiry  → 401 if bad
     ──► service: does this user own order 48213?     → 403 if not
```

- **401 Unauthorized**: we don't know who you are (missing, invalid or expired token).
- **403 Forbidden**: we know who you are, and you're not allowed.

:::danger IDOR: the most common API bug
A logged-in user changes `/orders/48213` to `/orders/48214` and sees a stranger's order. Authentication passed, but nobody checked **ownership**. Check that the resource belongs to the caller **on every request**, in the service, not only in the UI. Random, unguessable IDs help, but they don't replace the check.
:::

Role-based access (**RBAC**: customer, restaurant, support, admin) covers most needs; **row-level security** in the database is a strong second line of defence.

## Protecting data

| Where | How |
| --- | --- |
| In transit | TLS everywhere (HTTPS); mTLS between internal services (Course 2) |
| At rest | Disk and database encryption with keys in a KMS |
| Passwords | **Never** stored; store a slow hash: bcrypt or argon2 |
| Secrets (API keys, DB passwords) | A secrets manager (Vault, AWS Secrets Manager), never in code or Git |
| Card numbers | Don't store them: tokenise with the payment provider |

## Common attacks and defences

| Attack | What it is | Defence |
| --- | --- | --- |
| **SQL injection** | Input becomes part of a query: `' OR 1=1 --` | Parameterised queries; least-privilege DB users |
| **XSS** | Injected script runs in other users' browsers | Escape output; Content-Security-Policy; httpOnly cookies |
| **CSRF** | Another site makes your browser send a request with your cookies | SameSite cookies; CSRF tokens |
| **IDOR** | Accessing other users' objects by changing an ID | Ownership checks on every request |
| **Stolen token** | Someone replays your token | Short expiry; refresh-token rotation; revocation lists |
| **Credential stuffing / DDoS** | Bots at scale | Rate limits, CAPTCHA, a WAF, a CDN that absorbs floods |

## In the next lab

You'll write the guard in front of `GET /orders/:id`: verify a signed, expiring token (401), then check ownership (403) and existence (404), with admins allowed through. Hidden tests try forged, tampered and expired tokens.

## Say this in the interview

> "Short-lived JWT access tokens with rotating refresh tokens. The gateway verifies signatures and expiry, and every service checks ownership of the resource, which is the IDOR defence. TLS everywhere, secrets in a secrets manager, passwords hashed with argon2, and card data tokenised by the payment provider."
