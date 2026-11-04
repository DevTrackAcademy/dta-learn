At scale, security problems are distributed-systems problems: tokens issued in one place and checked in a hundred, services that must prove who they are to each other, secrets that rotate, and partners that call your APIs.

::video[Security at Scale: Tokens, Zero Trust and Webhooks]()

## OAuth 2.0 and OpenID Connect

- **OAuth 2.0** is **delegated authorization**: an app gets limited access to an API on a user's behalf ("let this app read my calendar"), without seeing their password.
- **OpenID Connect (OIDC)** adds **authentication** on top: an **ID token** saying who the user is ("Sign in with Google").

The flow for web and mobile apps is **Authorization Code + PKCE**:

```text
1. app → identity provider: /authorize?client_id…&code_challenge=SHA256(verifier)
2. user logs in and consents → redirect back with a short-lived ?code=
3. app → IdP: /token with code + code_verifier   (PKCE proves it's the same app)
4. IdP → app: access token (~15 min) + refresh token (+ ID token for OIDC)
```

Use **client credentials** for service-to-service calls with no user. The old implicit and password grants are deprecated.

## Token lifetimes and revocation

| Token | Lifetime | Stored | Revocation |
| --- | --- | --- | --- |
| Access token (JWT) | 5–15 min | Memory | Effectively expiry; a denylist for emergencies |
| Refresh token | Days–weeks | Secure storage, httpOnly cookie | Server-side; **rotate on every use** |

**Rotation with reuse detection:** every refresh returns a new refresh token and marks the old one used. If a **used** token is ever presented again, someone has a stolen copy, so **revoke the whole token family** and force a fresh login.

## Zero trust inside the network

"Inside the firewall = trusted" fails the moment one service is compromised. Zero trust means **every call is authenticated and authorized**:

- **mTLS** between services: both sides present certificates (a service mesh such as Istio or Linkerd automates issuing and rotating them, often via SPIFFE identities).
- **Service-level authorization**: the payments service only accepts calls from orders and refunds, enforced by policy (OPA, mesh policies).
- **Least privilege** for every credential: database users, cloud IAM roles, API keys.

## Secrets and encryption keys

- Secrets live in a **secrets manager** (Vault, AWS Secrets Manager), are fetched at runtime and **rotated** automatically. Prefer short-lived dynamic credentials.
- **Envelope encryption**: data is encrypted with a data key; the data key is encrypted with a master key in a **KMS/HSM** that never leaves it. Rotation and audit happen at the KMS.

## Webhooks you can trust

Incoming webhooks hit a public URL. Verify each one:

1. **Signature**: HMAC-SHA256 over `timestamp.body` with a shared secret, compared in constant time.
2. **Timestamp tolerance** (~5 minutes): blocks replays of old, genuine webhooks.
3. **Event-id dedupe**: providers retry, so process each event once and answer 200 to duplicates.
4. Act on the event **asynchronously** (a queue), and return 2xx quickly.

## Multi-tenant isolation

For B2B products: `tenant_id` on every row, **row-level security** in the database, per-tenant rate limits, per-tenant encryption keys for sensitive data, and tests that try cross-tenant access, the IDOR of SaaS.

## In the next lab

You'll verify signed webhooks (signature, timestamp tolerance, malformed headers, replay dedupe), then implement refresh-token rotation that detects a stolen token being reused.

## Say this in the interview

> "OIDC with authorization code + PKCE for the apps; 15-minute access tokens and rotating refresh tokens with reuse detection. Inside, mTLS through the mesh with service-level authorization policies. Secrets come from Vault with rotation; PII is envelope-encrypted with KMS keys. Payment webhooks are HMAC-verified with a 5-minute window and deduped by event id."
