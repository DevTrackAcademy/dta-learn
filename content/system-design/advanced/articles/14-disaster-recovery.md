Zones fail. Regions fail. Someone runs a migration against production by mistake. **Disaster recovery** (DR) is the plan for getting back, and it's only real if you've practised it.

## RPO and RTO

| Term | Question | Example target |
| --- | --- | --- |
| **RPO**: recovery point objective | How much **data** can we lose? | < 1 minute of orders |
| **RTO**: recovery time objective | How long can we be **down**? | < 15 minutes |

Every choice below trades cost and complexity against these two numbers.

## Backups: the floor

- **Point-in-time recovery** (continuous WAL archiving) lets you restore to any second, say just before the bad `DELETE`.
- Copy backups to **another region and account**, so ransomware or an account compromise can't delete them.
- **Test restores on a schedule.** An untested backup is a hope, not a plan. Measure how long a restore takes: that's your real RTO for this path.
- Add soft deletes and a **delayed replica** (one that applies changes an hour late) for fast recovery from human error.

## Multi-region patterns

| Pattern | How | RPO | RTO | Cost / complexity |
| --- | --- | --- | --- | --- |
| **Backup & restore** | Restore into a new region | Hours | Hours | $ |
| **Pilot light** | Data replicated; minimal compute in the standby region; scale up on failover | Minutes | 10s of minutes | $$ |
| **Warm standby** | A scaled-down full copy running in a second region | Seconds–minutes | Minutes | $$$ |
| **Active-active** | Both regions serve traffic | ~0 for region-local data | ~0 (route away) | $$$$, plus multi-writer conflicts |

Active-active is hard because of **writes**: either each user's data has a **home region** (writes go there; other regions read replicas), or you need conflict resolution (CRDTs, last-write-wins) or a globally consistent database (Spanner, CockroachDB) that pays cross-region latency on each write.

## Failover mechanics

1. **Detect**: health checks from several vantage points, so one monitor's network blip doesn't trigger a failover.
2. **Decide**: automatic for clear-cut cases; a human for ambiguous ones, which risk a **split brain** between regions.
3. **Promote** the standby database. Async replication means the last seconds of writes may be lost (that's your RPO).
4. **Shift traffic**: DNS failover (with short TTLs) or anycast/global load balancers.
5. **Fail back** later, carefully: re-sync the old region first.

:::warning Hidden single-region dependencies
The failover plan works, except that your auth provider, secrets manager, container registry or DNS control plane only lives in the region that failed. Inventory every dependency on the recovery path.
:::

## Game days

Practise failures on purpose: kill a zone in staging, then in production during working hours; restore last night's backup into a scratch environment; fail over the database quarterly. Tools: AWS FIS, Gremlin, Chaos Monkey, LitmusChaos. Write down the gaps and fix them.

## Say this in the interview

> "Each user has a home region; orders are written there and replicated asynchronously to a warm standby region. RPO under a minute, RTO under 15 minutes, using DNS failover with 60-second TTLs and runbooks we drill every quarter. Backups use point-in-time recovery, are copied cross-region and cross-account, with monthly restore tests."
