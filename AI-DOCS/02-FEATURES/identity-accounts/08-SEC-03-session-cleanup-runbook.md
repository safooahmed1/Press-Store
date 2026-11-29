# SEC-03 — Expired-session cleanup operations and live test gate

Status: implemented and offline verified; live/operational verification remains pending. No live database operations or external scheduler activation authorized. JOB-AUTH-001 policy is canonical in03-technical-contracts.md.

## Invocation profile (not installed or executed here)

Use trusted absolute Node/application paths, authoritative writer database configuration from the managed secret environment, and no credentials in command arguments or logs:

```sh
MYSQL_QUERY_TIMEOUT_MS=5000 node server/src/jobs/run-job.js auth.cleanup-expired-sessions
```

The5s setting is an existing process configuration, not a new HTTP default. Running the generic CLI with another configuration changes the timeout; verifying this exact profile is a deployment gate. Only server/src/config reads environment settings. No .env loader or extra pool.

Proposed schedule: every15min (*/15 * * * *), external one-shot invocation. Do not install cron/MySQL EVENT/application timers or enable hosting automation in this task. Verify hosting scheduler support, paths, UTC/clock synchronization, credentials, connection budget and external process-timeout controls before operational approval. Named lock covers the same database/job on its dedicated query connection; another invocation returns busy successfully. Use the authoritative writer, not a lagging replica or differently named alias of the same job.

## Outcomes and recovery

Success job.finished includes cutoff, started/finished timestamps and integer batches/deleted/limited. An empty run has one acknowledged DELETE; hitting10000 exactly may set limited1 without proving backlog. Monitor repeated limited/busy/failure and sustained deletion rate: at15min cadence maximum nominal throughput40000rows/hour. Do not infer an actual backlog/volume from this bound. Cleanup does not imply physical file-space shrinkage.

A failed record omits uncertain counts; earlier batches may be committed. No immediate retry after deadlock, lock/query timeout, connection loss or acknowledgement failure. Rerun on the next approved schedule using a fresh cutoff; deletion is idempotent and affects expired rows only. A cutoff is fixed for the whole run; no extension of sessions. Failed disposal is a safe JOB_FAILED report, not proof the connection/lock closed; operations must verify/resolve the owned job session before further action. Never kill unrelated sessions or modify system services.

The30s budget only prevents admission of another batch. An in-flight5s client operation, server-side cancellation, connection setup and lock cleanup may finish afterward. Monitor runtime and lock contention; do not promise a hard30s process limit. UTC wall-clock skew can make expiry decisions unsafe; monotonic elapsed budget does not fix incorrect wall time. Batches are deliberately short to reduce range/next-key locking contention.

No session identifiers/hashes, tokens/cookies, passwords, identities, SQL/parameters or driver messages in ordinary reports. Protect structured logs and alert destinations. Existing access guards continue to reject expires_at equality even if scheduler is down. No new scheduler absence-based authentication bypass.

## Separately approved disposable-MySQL execution plan

Before execution capture host-level process/TCP/UNIX baselines with verified command return codes in the SAME execution namespace. Do not treat unavailable netlink/process inventories as empty. Capture source/harness hashes, confirm no unowned disposable roots, and enforce no-defaults, owned datadir/socket/PID/log/init paths, unused loopback port and scoped test-only credentials. Existing system MySQL must never be targeted; previous SEC-02 invalid host-baseline observation remains historical and is not a fresh safety proof.

Use the existing verified startDisposableMysql infrastructure only. Apply existing migrations in the fresh schema; no new migration is required. Verify index and actual DELETE EXPLAIN plan before high-volume cases (never EXPLAIN ANALYZE a destructive DELETE). Include large active/expired mixes and verify no unnecessary full-table access/filesort under the approved MySQL version.

Required cases: equality and±1microsecond; both scopes;0/1/499/500/501/10000/10001 eligible rows with stable hash ties; active authentication before/after cleanup; absolute expiry/last-seen; real creation/rotation/logout/expiry-extension races using explicit barriers; busy named-lock overlap and different ORD lock; partial progress/later-batch failure; real DELETE commit followed by injected lost ACK, timeout and safe rerun; row lock timeout; owned process interruption/recovery; active/identity rows unchanged. Verify counts reflect acknowledged work only.

Run existing ORD expiry suite, all SEC-01 admission cases, SEC-02 real COMMIT/image harness and complete backend integration against fresh disposable fixtures. Stop and preserve evidence on failure, perform owned cleanup, compare pre/post hashes and all unrelated worktrees, obtain independent read-only execution review. Validate actual host PID/socket/connection/root cleanup with nonzero inventory commands treated as BLOCKED. No production or full AUTH-005/Lane C acceptance follows automatically.


## 2026-11-29 — Approved local execution gate completed

The user separately approved disposable MySQL/full regression. SEC-03 focused24/24, SEC-02 image preservation26/26 and complete225/225 pass with strict host-level cleanup, unchanged system process/listeners and source fingerprints. Earlier authorization/status text above records the prior offline stage; the local live gate is now evidenced in10-SEC-03-mysql-verification.md. Scheduler installation/activation and production/operational approval remain unauthorized. Do not rerun archived drivers in place or overwrite historical receipts.

## 2026-11-30 — Public candidate disposition

Earlier pending/authorization statements above are historical. The accepted source now has the prior verified24/26/225 integration gates; see the public SEC-03 report derivatives and delivery security-publication attestation. No raw archive is included. The new candidate requires separate validation-exception and publication approval; no done/merge-ready or production gate is promoted.
