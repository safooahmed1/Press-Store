# Backend operations

This guide describes the production runtime transferred from backend revision
`80ab5f6eb6191b910b77a5082971297327c36b25`. It authorizes no database operation,
deployment, scheduler activation, or recovery action. Hosting, browser integration,
TLS/proxy/header, backup/restore and production security acceptance remain separate gates.

## Runtime and startup

Use Node 24.x and the root package manifest and lockfile. Run `npm ci` with build
dependencies available, then `npm run build` to generate the React client in `dist/`.
The backend is JavaScript and has no separate compilation step. After a separately
approved release, `npm start` runs `node server/src/server.js`: one Express process
serves the SPA, `/api/v1` APIs and controlled `/uploads/` image reads. Never package
local environment files, credentials, runtime uploads, logs or node_modules.

The application does not load `.env` files. Supply server configuration through a
protected process environment, never Vite variables, command arguments or logs.
The following table is a configuration template; secret values are deliberately
not supplied and must not be replaced with empty strings or example credentials.

| Variable | Requirement |
|---|---|
| NODE_ENV | production |
| PORT | Explicit integer 1–65535 |
| SESSION_SECRET | Protected nonblank secret; approve secret policy before release |
| APP_ORIGIN | Explicit HTTPS origin without credentials, path, query or fragment |
| UPLOAD_ROOT | Existing absolute readable/writable directory outside the application tree |
| MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD | Explicit identified database and protected credentials |
| MYSQL_PORT | Explicit integer 1–65535 |
| MYSQL_CONNECTION_LIMIT | Explicit integer 1–100 within the verified total process budget |
| MYSQL_CONNECT_TIMEOUT_MS | Explicit integer 1–60000 |
| MYSQL_QUERY_TIMEOUT_MS | Explicit integer 1–300000; session-cleanup invocation uses 5000 |
| MYSQL_MIGRATION_LOCK_TIMEOUT_SECONDS | Explicit integer 1–60 |
| BOOTSTRAP_ADMIN_PHONE, BOOTSTRAP_ADMIN_PASSWORD | Protected inputs for the explicit bootstrap CLI only |

Startup validates production inputs and canonical upload-root identity and briefly
creates/removes a private write probe there. It then checks database readiness,
loads feature routers, and verifies the built client before listening. It does not
run migrations, provision directories, seed data, bootstrap an admin, or schedule jobs.
Do not treat configuration validation as hosting or live database verification.

Keep uploads in an operator-verified persistent location outside deployment-managed
application directories. Verify native sharp support, process/connection budgets,
actual MySQL engine/version and TLS, HTTPS/proxy behavior, log retention, and
consistent database/upload backup and restore before release. Do not substitute a
database engine, disable TLS verification, or assume hosting durability.

## Explicit schema and administrator operations

Only after separate target, backup, privilege and operational approval, use
`npm run migrate` for forward migrations. It discovers 13 feature migrations in
addition to the foundation metadata migration. Preserve migration bytes, ordering,
checksums and interruption markers. MySQL DDL can partially commit: never drop,
mark applied, automatically retry, or reverse an interrupted migration. Inspect
actual schema/history first and obtain an approved recovery plan.

`node scripts/bootstrap-admin.js` is a separately authorized provisioning command.
It accepts no arguments, loads no environment file, runs no migrations and uses
protected BOOTSTRAP_ADMIN_PHONE/PASSWORD and MYSQL_* environment inputs. Matching
existing credentials leave the singleton admin unchanged; different credentials
fail without overwrite. This is not a password reset mechanism.

### Database handoff compatibility

The `press_store.sql` handoff is compatible with `feature/admin-account-settings`
at commit `39094821215ad6b72e49f81a25061e4aad0143b2`. All 14 migration names
and SHA-256 checksums in the dump match that commit. AUTH-006 requires no
schema changes or additional migrations.

The dump contains no administrator accounts, customer accounts, or active
sessions. Fresh environments require the separately authorized administrator
bootstrap procedure above. The dump contains `DROP TABLE` statements. Restore
it only into a fresh disposable schema. Never restore it over an existing
working database.

## One-shot jobs and session cleanup

Jobs are explicit CLI invocations with dedicated database connections and named
locks. Registration does not activate a scheduler. Supported names are
`auth.cleanup-expired-sessions` and `orders.expire-unpaid-cash`, invoked through
`node server/src/jobs/run-job.js <job-name>`. Use trusted application/Node paths
and authoritative writer database configuration, not a lagging replica.

For a separately approved expired-session schedule, the invocation profile is:

```sh
MYSQL_QUERY_TIMEOUT_MS=5000 node server/src/jobs/run-job.js auth.cleanup-expired-sessions
```

The proposed cadence is every 15 minutes (`*/15 * * * *`). Verify hosting scheduler
support, trusted paths, credentials, connection budget, UTC clock synchronization,
external process timeout and monitoring before activation. Never install a cron,
MySQL EVENT, application timer or hosting automation merely from this guide.

Cleanup fixes one UTC cutoff for the run and removes only expired sessions in
batches of at most 500, with at most 20 batches/10000 deletions and a 30-second
batch-admission budget. Equality at expiry is eligible. Guards reject expired
sessions even when cleanup is inactive. There is no identity deletion or extension
of session lifetime. An in-flight query and connection cleanup may outlast the
30-second budget; it is not a hard process deadline.

Monitor sanitized job.finished reports: completed/busy/failed, cutoff/timestamps,
and acknowledged integer batches/deleted/limited counts. A busy invocation exits
successfully. Failed reports omit uncertain counts; earlier autocommit batches
may have succeeded. Repeated limited/busy/failure reports need investigation.
At this cadence the nominal bound is 40000 deleted rows/hour, not a backlog claim
or a promise of reclaimed physical disk space.

Do not retry immediately after query/lock timeout, deadlock, connection loss or
lost acknowledgement. The next approved invocation uses a fresh cutoff. On failed
connection disposal, verify the owned session/lock before another invocation;
never terminate unrelated sessions. Session hashes/tokens, identities, SQL
parameters, credentials and raw driver errors must not enter ordinary reports.

## Ambiguous image writes and manual reconciliation

SEC-02 preserves possible committed images when COMMIT acknowledgement is lost or
rollback is unconfirmed. An error response can accompany a committed write. Do not
blindly retry image creates/replacements/deletions, delete files based on age, or
assume a later successful ROLLBACK proves a previous COMMIT failed. Filesystem and
MySQL changes are not crash-atomic. A warning may be lost on process failure.

1. Obtain operational approval and verified matching database/upload backups.
   Quiesce all image writers across processes and resolve outstanding transactions
   and uncertain connections. If those cannot be accounted for, stop and preserve files.
2. With writers quiesced, obtain an authoritative consistent inventory of ALL
   references: CAT owns `SELECT image_path FROM product_images` and
   `SELECT image_path FROM categories`; HOME owns
   `SELECT image_path FROM hero_slides`. Include inactive/soft-deleted history.
   Do not use a replica or active/public filters.
3. Inventory the verified upload root read-only without following symlinks. Record
   opaque published filenames, sizes and hashes in a protected operator report;
   inventory private staging files separately. Keep raw paths/bytes out of ordinary logs.
4. Compare all owner references with published files. Report referenced/present,
   referenced/missing, unreferenced candidates and unexpected files. Missing files
   require incident investigation/restoration, never removal of database references.
5. Reconcile affected versions and intended operations before any retry. Keep both
   possible image sets while outcomes remain uncertain. Candidate identification
   alone does not authorize deletion or automatic garbage collection.
6. Deletion requires separate approval, backups, continued writer quiescence and a
   fresh authoritative reference check immediately before removing only approved
   opaque paths through the existing storage boundary. Stop if writers resume,
   identity differs, inventory is incomplete, or references/transactions are unresolved.
7. Preserve reports/approvals, verify referenced images remain readable, and resume
   writers only with operational approval. Monitor capacity: preservation can leave orphans.

## Security and integration boundaries

SEC-01 counters are process-local and reset on restart. Login limits are 10 per
normalized phone/scope per 15 minutes and 60 per actual socket peer per 15 minutes
across scopes; registration allows 5 per peer/hour. Forwarding headers are ignored.
The shared password-work limiter admits two active scrypt operations without a
queue. Proxy aggregation and process count require deployment acceptance; these
controls are not distributed quotas.

This production transfer imports no new tests or QA evidence. Existing main tests
and documentation remain present. In particular, one inherited foundation runtime
test has an obsolete manifest-rejection assertion; its source-branch correction
is deliberately excluded. Run current backend verification tests in a separate
workspace against matching runtime hashes. Do not weaken production validation to
satisfy an old assertion. Integration readiness does not close feature, original
documentation-validator, hosting or production acceptance gates.
