# Runbook — Aiven Alpha V2: capacity, recovery and preventive action

**Status 2026-12-31 23:21 BRT: BLOCKED BY PROVIDER.** Aiven Primary project `lcsh-3393`, PostgreSQL service `alphabot`, free-1-1gb, `REBUILDING`. Recovery node `alphabot-7` is standby `syncing_data`, basebackup complete and WAL stream not progressing in the sampled state. Its physical disk touched ~99.46–99.98% on 31/12. **This is standby disk, NOT measured primary disk**. Render Oregon remains LIVE but cannot resolve the Aiven hostname; PG Studio returns 503. An application deploy or restart does not repair the provider's rebuilding node.

## Immediate recovery gate

1. Escalate existing support case [#112127](https://support.aiven.io/hc/requests/112127) to PostgreSQL operations. Explain that their manual capacity intervention on 29/12 temporarily worked but failed again on 31/12, ask for root-cause diagnosis including backup/WAL replay and disk consumption, and preservation of the *current* `alpha_prod_v2`. **No paid upgrade, reset, deletion or rollback is authorized without separate confirmation.**
2. **Do not repeatedly restart Render, force a fresh WhatsApp login, launch an Ohio/secondary writer, or import an earlier database.** Preserve WA auth and Postgres advisory lock. No manual DDL/DML while Aiven is REBUILDING.
3. When Aiven **reports RUNNING** and API/primary is routable: run read-only checks on `alpha_prod_v2`, compare counts (users, inventories, pets, Christmas star balances and receipts), verify Aiven primary physical disk timestamp/percent, confirm Render Oregon '/ready', single writer/advisory lock, and test live `!perfil`/`!natal` with current messages only. Check backlog and time-dependent events before any credit/replay.
4. If service stays REBUILDING, the only safe recovery is provider intervention or a specifically authorized restore/export to a **separate** destination. Do not overwrite recoverable writes after backup timestamp.

## Capacity audit on healthy service

From a trusted operator shell with an existing valid `DATABASE_URL` for **alpha_prod_v2**:

`node scripts/audit-aiven-storage-readonly.mjs > /tmp/alpha-v2-storage-audit.json`

The script checks database identity and writable-primary status, starts a **READ ONLY** transaction, and returns logical per-database, per-table and index sizes, row/dead-tuple estimates, replication slot retention estimate when permitted, and cumulative WAL counters. No player identifiers, passwords or game data are output. PostgreSQL query sizes **do not measure physical disk** and cumulative WAL stats **are not current WAL directory size**. If Aiven is unavailable, do not run the audit or mistake its absence for a zero footprint.

Inspect the PostgreSQL **primary node** `disk_usage` Aiven physical metric, its age and historical trend separately. Evaluate whether unexpected WAL retention, archive replay, temporary files, indexes or historical data is responsible. Compare time series before attributing causation; verify actual backups, retention and free space. Estimate realistic freed capacity before proposing cleanup; a delete may not release OS bytes absent VACUUM/rewrite.

## Guardrails and proposed prevention (NOT automatically deployed)

- Alert for invalid/old telemetry or non-RUNNING immediately, regardless of usage. Warn at 60% of fresh primary disk, high at 70%, critical at 80%, and treat failure to resolve Aiven DNS or PostgreSQL 503 as an **incident**. Alert for rapid growth >=3 percentage points per 24h.
- Never infer primary usage from a standby. During rebuilding the primary may be missing, but treat standby 95%+ as urgent provider escalation. Prevent repeated near-empty warning loops: every incident should include current status, age of sample, evidence and actions actually possible.
- Existing `cooldowns` cleanup of 200 rows cannot meaningfully protect a 1 GB database and must not be represented as an effective retention mechanism.
- After recovery and size audit, identify target historical tables and validated retention rules **individually**, exclude transactions/receipts, users, inventory, pets, auth Signal, balances, Raid settlement evidence, and Aiven backups. Obtain specific owner approval for each proposed deletion/archive. Test restore/export, query plans and disk reclaim in an isolated QA clone; measure reclaimed **physical** disk on primary. Schedule incremental retention only after evidence. Do not run `VACUUM FULL`, `TRUNCATE`, `REINDEX` or delete WAL under live workload without planned downtime and explicit approval.
- A hosted database capacity limit is not solved by monitoring software: if active data + WAL + required recovery headroom exceeds the plan, the sustainable solution requires provider-side capacity or a user-approved migration to a service with sufficient headroom. No zero-cost guarantee.
- Repeated outage near 01/01/2027 may prevent Christmas-star farming and spending. **Do not silently extend event dates, replay rewards or award compensation** without separate approval and evidence.

## Verification / rollback

No code modifying a database is included in this runbook. A standalone read-only audit file can be removed without changing runtime. A PR does not deploy. Record actual evidence and final action in STATUS_V2.md / CHANGELOG.md / CONTINUIDADE.md once completed.
