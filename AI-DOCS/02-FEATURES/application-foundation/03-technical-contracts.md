# Technical Contracts — Application Foundation

## 1. Ownership

**Owns**
- Routes/screens: `/api/v1/health`; React/Express bootstraps and feature manifest loaders.
- Source paths: FND paths in `source-tree-blueprint.md`.
- API endpoints: health and canonical HTTP/error behavior.
- Entities/write authority: migration registry and infrastructure metadata only.
- Jobs/events: job runner/registry shell, not feature logic.
- Configuration: database, session-secret input boundary, origins, port, upload root, environment.

**Must Not Touch**
- `src/features/**` and `server/src/features/**` — owned by named business features.
- `src/shared/ui/**` — owned by UI.
- `server/src/platform/auth/**` — owned by AUTH.

**Exposes**
| Contract ID | Type | Name | Consumers | Canonical Section |
|---|---|---|---|---|
| API-FND-001 | API | Health/readiness | operations | §3 |
| HTTP-FND-001 | error/transport | Success/error envelope and request ID | all features | §10 |
| DB-FND-001 | service | Pool, transaction, migration interfaces | server features | §4 |
| STO-FND-001 | service | Validated local image put/delete/public URL | CAT, HOME | §8 |
| JOB-FND-001 | service | Feature job registration and run evidence | ORD | §5 |
| CFG-FND-001 | configuration | Validated server configuration | platform/features | §9 |
| APP-FND-001 | client integration | Feature action registration and dispatch | CAT, CART, app composition | §6 |

**Consumes**
| Contract ID | Owner Feature | Used By | Required Version/Behavior |
|---|---|---|---|
| None. | None. | None. | None. |

## 2. Source Tree Contract

| Planned Path/File | Responsibility | Created By Task | Must Not Contain |
|---|---|---|---|
| `src/app/**`, `src/routes/**`, `src/shared/api/**` | Client providers, React Router discovery/composition, Axios/error setup | FND-001, FND-003 | Feature behavior |
| `server/src/app/**`, `server/src/config/**` | Express composition and validated config | FND-001, FND-003 | Secret literals/domain rules |
| `server/src/platform/db/**` | MySQL pool, transaction, migrations | FND-002 | Feature SQL |
| `server/src/platform/http/**` | HTTP validation/error middleware | FND-003 | Feature-specific codes without registration |
| `server/src/platform/storage/**` | Local storage adapter | FND-004 | Catalog/homepage decisions |
| `server/src/platform/observability/**` | Safe logs/correlation/health helpers | FND-005 | External analytics |
| `tests/helpers/**`, `tests/e2e/**` | Shared test and release harness | FND-005 | Production credentials |
| Root scripts/config | Build, start, lint, test, Hostinger runbook | FND-006 | Docker/VPS configuration |

### FND-002 bounded integration ownership — FND-DEC-002

The following exact additions supplement FND-002's existing `server/src/platform/db/**`, `scripts/migrate*`, and FND DB test ownership. They do not transfer the general app/configuration or root-tooling responsibilities assigned above. Approval records ownership only; the current user instruction permits documentation changes, not implementation.

| Additional Path/File | Permitted FND-002 Change Only |
|---|---|
| `server/src/config/database-config.js`, `server/src/config/database-config.test.js` | Centralized database configuration validation, bounded pool/time options, and focused tests |
| `server/src/app/start-server.js` | Create/check pool before listening, inject database readiness, clean up failed startup |
| `server/src/server.js` | Close pool after HTTP shutdown |
| `server/src/app/foundation-runtime.integration.test.js` | Database startup failure, readiness, and lifecycle regressions |
| `package.json`, `package-lock.json` | Approved driver and explicit migration command only |
| `test.config.js` | Restrict test discovery to source tests, excluding dependency tests |
| `eslint.config.js` | Include migration CLI in Node lint coverage |

No frontend, business-feature, AUTH, storage, observability, general HTTP, or release implementation is included. Shared configuration/composition/tooling paths must not be written concurrently by another developer.

## 3. API Contracts

### API-FND-001 — Health
| Field | Value |
|---|---|
| Method and path | `GET /api/v1/health` |
| Authentication | None |
| Permission | None |
| Idempotency | Safe read |

Request:
```json
{}
```

Success response:
```json
{"data":{"status":"ready"},"meta":{"requestId":"opaque"}}
```

| Error Code | HTTP/Transport Status | Condition | Client Behavior |
|---|---:|---|---|
| `SERVICE_UNAVAILABLE` | 503 | Required dependency is not ready | Do not route traffic; operator investigates |

## 4. Data Contracts

### MigrationRecord (`owner: FND`)
| Field | Type | Required | Default | Constraints | Index/Relationship |
|---|---|---|---|---|---|
| migrationName | varchar | yes | None. | unique immutable name | primary/unique |
| checksum | varchar | yes | None. | detects changed applied migration | None. |
| appliedAt | datetime UTC | yes | current UTC | immutable | indexed |

Lifecycle: append once per applied migration.  
Concurrency/transaction rule: migration runner holds a database lock and never reapplies a matching record.

### DB-FND-001 — Approved migration failure/recovery semantics

FND-DEC-002 approves the following behavior for future FND-002 implementation; it is not implementation evidence.

- Hold a database-scoped named lock on one dedicated connection throughout migration execution. Migration names and SHA-256 checksums are immutable; matching completed records are skipped and checksum mismatches stop execution.
- Before executing a migration, persist its name, checksum, and UTC start time in the FND-owned infrastructure table `migration_execution_state`. This interruption marker is separate from completed MigrationRecord history; no business tables are authorized.
- After successful execution, atomically insert the completed MigrationRecord and remove the marker. Failure, connection loss, or process interruption leaves an unresolved marker that blocks subsequent migration execution and automatic retries.
- MySQL DDL may implicitly commit. Never promise migration-wide DDL rollback, automatically retry unresolved migrations, alter completed history, or silently mark a migration applied. Application data transactions still require rollback on failure; that promise does not extend to DDL.
- Recovery requires separate user approval, explicit inspection of actual schema/data state, and documented evidence. The approved recovery procedure must either complete the intended migration or restore a verified pre-migration state before retry. This contract authorizes no recovery operation.
- Document and test migration ordering and recovery procedures before runner acceptance. Ordinary application startup never executes migrations.

## 5. Events and Background Jobs

| Contract ID | Event/Job | Producer | Consumers | Payload | Retry/Ordering/Deduplication |
|---|---|---|---|---|---|
| JOB-FND-001 | feature job runner | FND | ORD | job name, started/finished time, counts, error summary | one named job lock; feature logic must be rerunnable |

Under FND-DEC-013, `server/src/jobs/run-job.js` discovers a named job from the
`jobs/manifest.js` files of server features. Each manifest exports `job` with a unique
`name` and `run({query, cutoff})` function. The job receives one UTC cutoff and
a prepared-query handle on a dedicated autocommit MySQL connection.

The runner holds one named lock per database and job for that connection. If the
lock is busy, the command exits successfully with `status: 'busy'`. On completion
it emits a structured record with the job name, UTC start/finish, cutoff, and safe
integer counters. Failure records contain a fixed error code and the CLI exits 1.
Scheduling invokes this one-shot command outside HTTP startup.

## 6. Shared UI Contracts

| Contract ID | Component | Props/Input | States | Consumers | Accessibility |
|---|---|---|---|---|---|
| APP-FND-001 | `FeatureActionRegistry` | stable action ID and validated payload; one registered handler per action | registered, unavailable, pending, failed, succeeded | CAT and CART | triggering control owns focus/status; unavailable actions fail visibly |

`APP-FND-001` is provided by `FeatureActionProvider` at the client root. Consumers use
`useRegisterFeatureAction(id, handler)` to register one lowercase kebab-case ID for their mounted
lifecycle, and `useFeatureAction(id)` to read its state and dispatch a payload. Registration returns
cleanup through the hook effect; duplicate IDs reject. The registry validates action IDs and handler
availability only. The owning feature validates its own domain payload and receives the original
handler error through the `failed` state. Dispatch rejects unavailable or already-pending actions.

## 7. Permissions and Security

Health exposes no version, environment, schema, or credentials. HTTP hooks support same-origin cookies, CSRF, safe body limits, and owner guards. The platform does not grant permissions itself.

## 8. External Integrations

STO-FND-001 writes only within the configured Hostinger upload root, generates filenames, and returns
an opaque relative public URL. It accepts an original filename, declared MIME type, and bytes; all three
must agree with a fully decoded JPEG, PNG, or WebP image. Encoded input is limited to 5 MiB, decoded
dimensions to 8000×8000 and 40 megapixels, and animated/multipage input is rejected. Accepted images
are auto-oriented, stripped of metadata, and safely re-encoded by `sharp` before atomic persistence.
Deletion accepts only adapter-generated opaque paths, and the compensation helper removes a newly
written file when the owning operation fails. No external storage provider is used in V1.

`createImageStorage(options)` exposes `put(upload)`, `delete(storedPath)`, `urlFor(storedPath)`, and
`withCompensation(upload, operation)`. `put` returns the opaque `path`, relative `publicUrl`, normalized
content type, dimensions, and encoded size. Limits can be configured only to values stricter than the
approved maxima. Storage errors expose a stable `code`; decoder/filesystem causes remain server-only.

## 9. Configuration and Secrets

`NODE_ENV`, provider `PORT`, MySQL configuration, `SESSION_SECRET`, `APP_ORIGIN`, `UPLOAD_ROOT`, and upload limits are server-only. Production values have no defaults. A-002 is confirmed by FND-DEC-002: use `mysql2/promise`, explicit parameterized SQL, and forward SQL migrations without an ORM or query builder; exact driver compatibility/version remains to be verified and recorded during authorized implementation.

FND-002 uses discrete `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD` inputs with validated finite pool/time limits; production connection settings have no defaults. Only `server/src/config/` reads environment values. Do not automatically load environment files or access the existing `server/.env`. Integration tests require an explicitly designated disposable database and test-only credentials. TLS configuration must follow verified hosting requirements, not invented values. Authentication/session/upload settings remain outside FND-002.

Approved lifecycle wiring checks database connectivity before listening, injects database readiness through the existing `isReady` callback, cleans up startup failures, and closes the pool after HTTP shutdown. No migration runs on application startup. Hosting MySQL engine/version, TLS requirements, connection limits, and migration privileges are open verification items under FND-DEC-002; no hosting compatibility is claimed.

## 10. Error, Retry, and Recovery Behavior

HTTP-FND-001 is `{error:{code,message,fieldErrors?,requestId}}`. Unknown errors map to `INTERNAL_ERROR` without detail. Transactions roll back; file writes use compensation; safe reads may retry only bounded transient connection errors.

FND-003 freezes the HTTP boundary as follows:

- `requestContext` creates an opaque server request ID and returns it in `X-Request-Id`; inbound IDs
  are never trusted. `sendData` emits `{data,meta?}`. Only `HttpError` messages are exposed; malformed
  JSON, oversized bodies, unknown routes, and unknown exceptions map to safe stable envelopes.
- JSON bodies are capped at 64 KiB and URL-encoded bodies at 16 KiB/100 parameters. Multipart
  handling remains with STO-FND-001. Feature validators use `validateRequest(source, validator)` and
  return `valid(value)` or `invalid(fieldErrors)`; sanitized values live under `req.validated`.
  Validator field messages accept a string or string array and the envelope emits non-empty arrays.
- The shared Axios `apiClient` targets same-origin `/api/v1`, sends cookies intentionally, and
  normalizes canonical server failures into `ApiError`. Malformed/non-envelope failures never expose
  response internals.
- `AppProviders` owns one React Query client. Safe reads retry at most once for network/5xx failures;
  4xx reads and every mutation do not retry by default. Feature owners still define query keys,
  endpoint functions, DTO parsing, invalidation, and domain validation.
- No shipping endpoint, DTO, configuration, or client behavior exists. `/api/v1/shipping` remains a
  canonical `NOT_FOUND` response under REQ-SCOPE-001.

DB-FND-001 transaction query failure is terminal for that transaction handle. Queued and later queries reject without driver execution, caught query failures still prevent commit, and rollback/connection cleanup remain mandatory. Nested `database.transaction()` calls on the same database instance are unsupported and reject before acquiring another connection; unrelated concurrent top-level transactions remain permitted. FND-002 adds no implicit savepoints or transaction retries.

## 11. Performance and Limits

Global JSON/form limits are the explicit 64 KiB/16 KiB limits above. Upload limits are configured and enforced before/after decode. Database pools are bounded. API lists must paginate at feature owners.

### FND-005 operational implementation

`createLogger({ environment, sink })` emits one JSON line per event. Only timestamp, level,
environment, stable event name, server-generated UUID request ID, route template, HTTP method,
status, nonnegative duration and stable error code are retained. Other fields (including bodies,
headers, cookies, phone/payment data, SQL, exception messages and stacks) are discarded. Missing
request metadata is null. The default sink is process stdout; synchronous and asynchronous sink
failures are contained. Event names and route templates are trusted developer declarations, never
user input. There is no arbitrary message or user-metadata channel.

Request logging runs after request context and before body parsing. It emits exactly one completion
or aborted event, includes only declared route templates with their static API mount, and records
the canonical response error code without altering the response envelope. Unmatched paths are
`<unmatched>`; nested mounts whose declared full template cannot be established are `<unresolved>`.
No request URL, query string, route parameter value or inbound correlation ID is logged.
Startup readiness/failure events use stable codes and never log configuration or exceptions.

FND-005 additionally owns the minimal wiring in `server/src/app/{create-app,start-server}.js`,
`server/src/platform/http/responses.js` (response-local error code only), `test.config.js` and
`eslint.config.js` (shared test discovery/lint only). See FND-DEC-004 for the approved development
dependency exception. No DB interface, API envelope or consumer contract changes.

Shared helpers provide disposable HTTP/temporary-directory cleanup and query counting through the
existing DB-FND-001 surface. Query counters retain counts only, never SQL/values. Real-MySQL sanity
checks use a disposable-only indexed fixture, bounded parameterized reads and EXPLAIN; they do not
claim business-query or hosting performance. Client sanity checks use the existing React Query
client to verify in-flight deduplication and retry limits, without changing cache freshness policy.

## 12. Contract Change Rule

### FND-006 local production wiring — FND-DEC-005

FND-006 owns `server/src/config/production-config.js` and focused tests, minimal production startup
wiring in `server/src/app/start-server.js`, same-process upload reads in `server/src/app/production-uploads.js`
and `create-app.js`, production tests in `tests/e2e/**`, the root production-test script and the
runbook `AI-DOCS/03-DELIVERY/hostinger-runbook.md`. These stay within FND's canonical paths; no feature
consumer interface is changed. STO-FND-001's default opaque `/uploads/<generated-name>` URLs become
readable by the same Express process. The storage adapter's existing path validation remains the
single filename authority; serving accepts only GET/HEAD of existing regular files and rejects
symlinks, hidden paths, directories and unsupported names. Upload misses never reach SPA fallback.

For production, startup validates `SESSION_SECRET` presence (AUTH still owns secret-strength/session
policy), `APP_ORIGIN` as one HTTPS origin without credentials/path/query/fragment, and `UPLOAD_ROOT`
as a pre-provisioned absolute readable/writable directory outside the application/release tree.
Canonical path overlap and a bounded exclusive write/delete probe are checked before database
creation/listening. No upload directory is silently created by this release check. Production
configuration is read only under `server/src/config/`; no environment file is read or loaded.
Development/test behavior and the database contract remain unchanged. Configuration injection used
by tests still goes through the same production validation. No origin middleware, proxy trust,
CSRF or cookie/session behavior is invented; those remain AUTH/release prerequisites.

The Node 24 root build/start surface is retained. Local production tests explicitly substitute a
fake DB and never constitute live database, session persistence or Hostinger compatibility evidence.
The runbook must keep these unverified acceptance items and the missing validator visible.

Changes to envelopes, config names, database/storage/job interfaces, or manifest loading require FND approval, named consumer updates, full integration tests, and explicit user approval if architecture changes.

## 13. Assumptions and TODOs

> **CONFIRMED A-002 — 2026-10-23:** use `mysql2/promise`, explicit parameterized SQL, and forward SQL migrations with an FND-owned runner; no ORM or query builder. See FND-DEC-002 and the assumptions register. Exact driver version and hosting compatibility remain development verification items, not unresolved technology selection.

### FND-001 runtime seam implementation — amended 2026-10-30

> **ASSUMPTION A-008:** manifests are named `manifest.js` immediately inside each feature directory and expose a named `feature` export. This fills the previously unspecified file/export convention; AUTH now consumes the server seam under FND-DEC-009. FND-003 remains the documented contract freeze point.

- Client discovery: `src/features/*/manifest.js`, using Vite glob discovery. The export is `{ id, routes: [{ path, load }] }`; `load` resolves a module whose default export is a React page. IDs are unique lowercase kebab-case. `App` owns `BrowserRouter`; FND-owned `src/routes/RouterApp.js` turns the validated manifests into lazy `Routes`/`Route` entries. Paths are absolute and support lowercase static segments plus named lowercase dynamic parameters (for example, `/products/:productid`). `/api`, wildcards, optional parameters, trailing slashes, duplicate literal paths, and duplicate dynamic signatures are rejected. Static and dynamic siblings are allowed and React Router ranks static paths first. Empty/unmatched routes render nothing until a feature owns that experience. Suspense and an app error boundary provide minimal loading/failure infrastructure. Feature navigation remains feature-owned; this contract does not require `Link`/`NavLink` conversion.
- Server discovery: `server/src/features/*/manifest.js` with named `feature` export. FND-DEC-009 (approved 2026-11-02) permits one descriptor or an array. Each descriptor is `{ id, path, router }` or `{ id, path, createRouter(context) }`, never both router forms. IDs are unique lowercase kebab-case; paths are unique single-segment lowercase kebab-case mounts below `/api/v1`; `/health` is reserved. `loadFeatureManifests(root, context)` validates the entire descriptor registry before calling factories sequentially with a shared shallow-frozen context, then validates resolved router functions before composition. `startServer` injects its existing lifecycle-owned `database`, runtime `config` and validated production `appOrigin`; features must not create a second pool. Existing static manifests remain supported. Missing feature trees/directories without manifests are allowed; invalid/duplicate descriptors, imports or factory results prevent startup and listening, with the existing pool cleanup. Client routing and API envelopes are unchanged.
- Config currently validates only `NODE_ENV` and `PORT` in `server/src/config/`. Development/test default to port 3000; production requires an explicit valid port. Environment files are not loaded. Database/session/origin/upload validation remains with the appropriate later tasks; this is not the complete CFG-FND-001 release gate.
- Health currently reports runtime readiness, with an injectable fail-closed dependency check. No MySQL readiness exists before FND-002. A minimal request ID and sanitized runtime errors preserve the existing envelope; FND-003 still owns full HTTP/validation/transport infrastructure.
- Production composition checks for `dist/index.html` before listening, serves built assets and HTML document routes, and reserves `/api` before fallback. Missing assets, hidden paths, unsupported methods, and non-HTML requests do not receive SPA HTML. FND-006 still owns release packaging and the Hostinger runbook.

## 14. AUTH-003 bounded configuration/tooling amendment

FND-DEC-010 approves server/src/config/admin-bootstrap-config.js and its colocated test. The
reader validates required string inputs BOOTSTRAP_ADMIN_PHONE / BOOTSTRAP_ADMIN_PASSWORD without
including values in errors; AUTH services retain normalization/password-policy ownership. Only
the explicit AUTH bootstrap CLI consumes this reader. No environment file is loaded, no ordinary
startup configuration is changed, and DB-FND-001 remains unchanged. ESLint's existing Node files
add only scripts/bootstrap-admin*.js. See AUTH contracts §16 and AUTH-DEC-008 for provisioning policy.


## 2026-11-04 — CAT-003 storage-context amendment (FND-DEC-011)

The existing router-factory context additionally exposes storageConfig: frozen {root} or null for test contexts with no injected storage. startServer accepts an optional storageConfig argument. Production root is taken from validated productionConfig.uploadRoot; a conflicting override is rejected. Development validation/UPLOAD_ROOT reads live only in server/src/config/catalog-storage-config.js; default follows blueprint uploads/. Test mode defaults to null even if a host UPLOAD_ROOT exists. Callers writing test images must explicitly inject a new temporary fixture root. This adds no env-file loading or second pool, and does not alter STO-FND-001 put/delete/urlFor/compensation or FND production upload serving. CAT consumes the shared adapter in its approved manifest.


## 2026-11-04 — Nested resource mount amendment (FND-DEC-012)

Server descriptors may mount canonical multi-segment lowercase kebab-case paths, including /admin/settings. Exact duplicates and invalid IDs are still rejected before factories/composition. Empty/traversal/encoded/parameter segments, trailing slash/whitespace and reserved /health namespace are rejected. Prefix overlap is allowed only with normal Express fall-through: a parent feature must guard/handle only its owned child resources and call next for unrelated paths. No mount sorting, contract aggregator, route injection, pool or config-interface change is introduced. SET consumes the existing shared frozen context.

## 2026-11-06 — HOME reuses approved nested mount composition

HOME-DEC-002 authorizes reusing the exact FND-DEC-012 loader/test changes and CAT-DEC-009 resource-scoped guards/fixture-prefix changes from the SET worktree. /admin/homepage is an independent nested mount; CAT falls through for it, retaining guards on CAT resources. No SET feature/migration/business implementation, new environment reader, pool or dependency is transferred. Original SET work remains separate/unmodified, and full owner integration remains open.


## SEC-03 — AUTH consumption and narrow JOB-FND-001 teardown hardening

User approved AUTH as an additional consumer of the existing job manifest/registry/dedicated autocommit query/named-lock interface. AUTH job policy remains owned by identity-accounts JOB-AUTH-001. No registry signature, HTTP contract, SQL transaction interface or ORD algorithm changes.

Contain a synchronous dedicated mysql2 connection.destroy() exception in runner teardown so it cannot bypass safe job.finished reporting. Mark the outcome failed/JOB_FAILED, omit success counts, and never claim disposal succeeded or earlier autocommit deletes rolled back. Existing release-lock-failure fallback still relies on successful connection destruction. Logging/reporting exceptions remain contained. Real mysql2 destruction is synchronous; unresolved disposal remains operational intervention, never immediate batch retry/reuse. Existing ORD runner behavior requires regression coverage.

SEC-01/SEC-02 source/test prerequisites are carried forward from their accepted hash manifest, not by importing dirty owner documents. Their accepted contracts/evidence remain in the preserved prerequisite worktrees; no change to those controls or historical records is authorized.

## 2026-11-27 — SEC-02 transaction outcome and image safety amendment

Approved coordinated BE remediation; this section supersedes blanket rollback/compensation promises above for uncertain outcomes. DB-FND-001 keeps existing error codes, safe messages, transaction-only handles and no retries. Private error metadata distinguishes NOT_STARTED (no transaction start attempted), ROLLED_BACK (pre-COMMIT rollback acknowledged), ROLLBACK_UNCONFIRMED, COMMIT_UNKNOWN (set before asynchronous COMMIT; any missing acknowledgement), and COMMITTED. An uncertain COMMIT is never reclassified by subsequent ROLLBACK; its connection is discarded. Release/disposal failures do not replace a primary error or acknowledged committed result. Metadata survives supported cause/AggregateError wrappers and cannot downgrade a dangerous outcome.

STO-FND-001 keeps put/delete/urlFor/withCompensation signatures and validation. withCompensation deletes new files for ordinary pre-transaction failures, NOT_STARTED and ROLLED_BACK; it preserves files for ROLLBACK_UNCONFIRMED, COMMIT_UNKNOWN and COMMITTED. Nested upload scopes preserve every published member of an uncertain batch. Owners must propagate transaction exceptions (or preserve their cause); no callback may hide a committed write behind an unrelated error. Callbacks do not perform fallible post-commit work inside compensation scopes. Optional onReconciliationRequired receives no arguments and is best-effort, including async rejection; default warning has fixed safe text/code. No paths/driver causes are emitted.

FND HTTP composition emits a non-throwing database.reconciliation.required warning with server requestId and fixed IMAGE_RECONCILIATION_REQUIRED code for preservation outcomes. Public errors remain unchanged, including generic 500 INTERNAL_ERROR for ambiguous DB failures. CAT/HOME obsolete cleanup occurs only after acknowledged success outside new-file scopes. No migration, automatic retry, collector, destructive reconciliation or distributed atomicity promise. Recovery: 09-SEC-02-image-reconciliation.md.

## 2026-11-30 — Public candidate disposition

Earlier pending/authorization statements above are historical. The accepted source now has the prior verified24/26/225 integration gates; see the public SEC-03 report derivatives and delivery security-publication attestation. No raw archive is included. The new candidate requires separate validation-exception and publication approval; no done/merge-ready or production gate is promoted.
