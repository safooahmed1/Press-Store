# Change Log — Identity and Accounts

### 2026-10-31 — AUTH-004 frontend authentication screens

- Added feature-manifest routes for customer login, registration, Account, and separate admin login. The feature-owned API adapter targets the frozen real endpoints; fixture adapters live only under AUTH tests.
- Added Egyptian `01xxxxxxxxx`/`+201xxxxxxxxx` client normalization, safe canonical error handling, React Query session/mutation state, pending submit protection, focused validation, safe account unauthorized recovery, and customer logout cache clearing.
- Used the existing editorial Press Store tokens and primitives without changing shared UI or server code. Browser DOM QA recorded no horizontal overflow at 375, 768, and 1440px; the 375px mobile composition covers the constrained equivalent of a zoomed tablet layout.
- AUTH-004 is done as fixture-only FE work and `WS-AUTH-FE` is `ready-for-integration`; AUTH remains open until the real backend and AUTH-005 security gate pass.

### 2026-12-21 — AUTH-004 integration review

- Corrected the registration test to select the first field message when multiple validation alerts are present. Set test-only React Query garbage collection to zero and use the JSDOM canvas stub pattern. No production behavior changed.

## 2026-11-02 — AUTH-001 identity and session primitives

- User authorized next backend task, reconfirmed Egyptian-only phones and approved AUTH-DEC-003.
- Added additive forward identity/session migrations, parameterized credential/safe-summary reads,
  fixed-parameter scrypt hashing, scoped hashed-token sessions and production-safe cookie helpers.
- Added focused phone/password/lifecycle/cookie/repository tests and opt-in real-MySQL migration,
  uniqueness, singleton-admin, actor-FK, rotation rollback, expiry and persistence checks.
- Real-MySQL suite is not executed; documentation validation stays BLOCKED / NOT RUN.
- AUTH-001 remains in-progress. No APIs, FE source, new dependencies, commit, push or later task.

## 2026-11-02 — AUTH-001 remaining database verification

- User authorized remaining AUTH-001 work, including isolated actual MySQL tests.
- Initial actual-DB run passed 2/2. Strengthened restart coverage by closing/recreating the pool
  as well as the service, then ran the combined suite: 13 passed, 0 failed, 0 skipped on MySQL 8.4.11.
- Confirmed migration upgrade/rerun, uniqueness/single-admin/actor constraints, scoped sessions,
  atomic failed-rotation rollback, expiry, idempotent revocation and persisted session lookup.
- Verified no remaining MySQL process/private fixture root. Lint passed after the test change.
- Original documentation validation remains BLOCKED / NOT RUN (missing script, invocation exit 2).
- AUTH-001 now blocked on that check. No new dependency, application database access, commit or push.

### 2026-11-02 — Authorized AUTH-001 preservation and push

- User explicitly authorizes one checkpoint commit of the current reviewed work and a non-force
  push to origin/work/AUTH-backend. Prior session-specific no-commit/no-push notes remain historical.
- Planned subject: `chore(AUTH-001): checkpoint verified identity and session foundation`.
- Includes AUTH-001 code/tests/docs and the current user's FND acceptance notes carried as dependencies.
- Existing 13/13 actual-MySQL/focused checks, lint/build and prior regression evidence retained;
  no application or live-DB checks rerun for Git-only preservation.
- Original docs validation remains BLOCKED / NOT RUN; AUTH-001 stays blocked, 0/5 complete.
- No completion commit, PR, merge, deployment or AUTH-002 work is authorized by this preservation step.

## 2026-11-02 — AUTH-002 development exception and composition preflight

- AUTH-DEC-004 records user approval to develop against the verified AUTH-001 checkpoint while its validator gate remains blocked.
- Reviewed the API-AUTH-001 contract, feature discovery, router registration and database startup lifecycle.
- Proposed bounded FND+AUTH composition amendment AUTH-DEC-005 to support two mounts and the existing lifecycle-owned database.
- Shared owner approval is required before source changes. No customer API implementation, test execution, dependency, database operation, commit or push.

## 2026-11-02 — AUTH-002 customer APIs and approved runtime composition

- User explicitly approved AUTH-DEC-005; FND-DEC-009 records the shared owner/consumer amendment.
- Added /auth customer register/login/logout plus /account using the existing FND-owned DB pool.
- Registration/customer session creation roll back together; duplicate normalized phone races
  return one success/one safe conflict. Login verifies absent identities against a precomputed dummy
  hash, rotates the current session and returns no credentials. Account/logout enforce customer scope.
- Kept bodyless FE logout compatible; mutations check Origin, register/login require JSON, and
  responses are no-store with safe canonical errors on validation, unauthorized and storage failure.
- Added factory/context/static compatibility tests, request validation and actual MySQL/HTTP cases.
- Observed full unit 136/136, final focused live AUTH 5/5, foundation non-live regression 50 reported
  checks, lint/build passes. Initial no-control-regex lint error was fixed without disabling the rule.
- Original documentation validation remains BLOCKED / NOT RUN. No acceptance checkbox promoted,
  new dependency, unrelated owner source, completion commit, push or next task.

## 2026-11-02 — Requested full test rerun

- Ran the entire unit suite (136/136) and entire integration suite with disposable MySQL enabled
  (66/66, no failures/skips), plus lint/build/whitespace checks; all code checks passed.
- Verified fixture cleanup; no existing application database, source or dependency change.
- Original docs validator remains absent, BLOCKED / NOT RUN. No completion/commit/push or next task.
- Exact commands and log locations are in verification-matrix §25.

### 2026-11-02 — Authorized AUTH-002 preservation commit and push

- User explicitly requested committing/pushing the verified AUTH-002 work and approved FND runtime amendment.
- Planned checkpoint subject: `chore(AUTH-002): checkpoint verified customer authentication APIs`.
- Existing full unit 136/136, full actual-MySQL integration 66/66 and lint/build/cleanup evidence
  remain in verification-matrix §25; no application test is rerun for Git-only preservation.
- Original documentation validation stays BLOCKED / NOT RUN; AUTH-002 is not marked done.
- Only checkpoint preservation/non-force branch push authorized; no PR, merge, deployment or next task.

## 2026-11-02 — AUTH-003 protected bootstrap and separate admin APIs

- Recorded user-approved early start AUTH-DEC-007, bootstrap/admin policy AUTH-DEC-008 and bounded
  FND config/tooling amendment FND-DEC-010 before implementation.
- Added explicit environment-only CLI, insert-only singleton bootstrap, safe conflict reconciliation,
  admin login/logout/session, strict validation, existing origin boundary, secure scoped sessions,
  safe DTOs/errors and no-store router responses. No dependencies, migrations or frontend changes.
- Focused 9/9; full unit 140/140; full integration with actual disposable MySQL 71/71, no skips;
  lint/build pass. Fixed a test expecting 422 for primitive JSON; FND correctly returns 400.
- Initial sandbox attempt failed (listen EPERM and MySQL initialization timeouts) and left four
  confined initializer children/roots. Unrestricted successful fixtures cleaned up, but normal
  host signaling was denied and sudo -n requires authentication. Cleanup remains blocked; unrelated
  system MySQL PID 1719 was not touched. Exact PIDs/paths and evidence are in §26.
- Original validator invocation exit 2, BLOCKED / NOT RUN. AUTH-003 blocked; completion remains
  0/5. No acceptance checkbox, completion commit, push, merge, deployment or later task.

### 2026-11-02 — Requested test rerun and host cleanup resolution

Full unit 140/140 and full actual-MySQL integration 71/71 pass without failures/skips; lint/build/
diff pass. Before rerun the four prior initializer PIDs were observed absent; removed only their
exact inactive temporary directories. Final host inventory: no disposable processes/roots, unrelated
system MySQL PID 1719 untouched. This resolves the prior cleanup blocker without rewriting failure
history. Original validator still exits 2, BLOCKED / NOT RUN; AUTH-003 remains blocked, AUTH 0/5.
No implementation change, independent review, commit, push, merge, deploy or next task. Exact
commands, logs and evidence: verification-matrix §27.

## 2026-11-02 — Independent review and authorized preservation commit/push

- Separate reviewer agent completed static read-only AUTH-003 review: PASS WITH WARNINGS, no
  confirmed actionable defects within approved scope. High residual login-abuse risk is the
  explicitly approved AUTH-005 deferral; original missing validator is not a code defect.
- User explicitly requested commit/push. Planned subject: `chore(AUTH-003): checkpoint reviewed admin authentication`.
- Preserve prior full unit 140/140, integration 71/71, lint/build and cleanup evidence (§27);
  no application test rerun for documentation/Git-only preservation. See §28 for review boundaries.
- Original validation remains BLOCKED / NOT RUN, AUTH-003 blocked, AUTH 0/5. No completion,
  PR, merge, deployment or later task. Existing stashes and unrelated artifacts preserved.

## 2026-12-21 — AUTH-001 identity and session closeout

The original validator and isolated backend verification passed on `work/AUTH-backend`. The existing identity and scoped session implementation remains at checkpoint `9b86081`. FND-002 and FND-003 remain accepted dependencies for downstream development, and A-005 is confirmed by AUTH-DEC-002. This records the AUTH-001 task gate. AUTH-002/003 and AUTH-005 retain their separate gates. Planned closeout subject `docs(AUTH-001): record verified identity foundation closeout`.

## 2026-12-21 — AUTH-002 customer API closeout

Reverified customer registration, login, account reads, and logout on the existing implementation. The original documentation validator, focused inputs and routing checks, and HTTP scenarios with disposable MySQL passed. The existing FND composition amendment remains as approved in AUTH-DEC-005 / FND-DEC-009. The backend task closes with checkpoint `7f3849f` preserved. Customer browser integration and the full AUTH feature gate remain open. Planned closeout subject `docs(AUTH-002): record verified customer API closeout`.

## 2026-12-21 — AUTH-003 admin API closeout

Reverified single-admin bootstrap, its idempotent CLI, admin login/session/logout, and customer/admin isolation on the existing backend implementation. The original documentation validator and all focused and broader backend checks passed. AUTH-BE is complete and ready for integration. The implementation checkpoint `7e3ca00` remains unchanged. Planned local subject `docs(AUTH-003): record verified admin API closeout`. Live AUTH feature acceptance remains an AUTH-005 gate.

## 2026-12-21 — Local AUTH backend lane integration

Integrated `work/AUTH-backend` at `f2e1a97` into `feature/AUTH-integration`, whose existing AUTH-004 frontend tip was `8c6741d`. Resolved documentation conflicts by retaining the backend task closeouts and frontend completion evidence. Server, client, and dependency files match their owning inputs. The combined branch records four of five completed tasks. AUTH-005 remains a separate task.

### 2026-12-21 — AUTH-004 password policy reconciliation

Customer registration and customer/admin sign-in now validate the approved AUTH-DEC-003 Unicode password bounds and submit valid passwords unchanged. Registration explains the length rule through the existing accessible field hint. Fixture errors use the validation envelope, and registration and session fixtures return only the documented account fields. The user authorized the frontend correction. Planned local subject `fix(AUTH-004): align forms and fixtures with password policy`. Browser and component verification used fixtures.

## 2026-12-21 — Local integration of the AUTH-004 policy correction

Integrated frontend correction `3c7acc8` into `feature/AUTH-integration` at `828a923`. Reconciled five documentation conflicts while preserving the closed backend task records and the original frontend policy evidence. The existing backend and package files were unchanged. This integrates the AUTH-004 correction, with AUTH-005 remaining separate.


## 2026-12-21 — AUTH-005 local security composition started

Composed the pinned AUTH admission policy, guard exports, and bounded session cleanup on the integration branch. Retained existing AUTH source outside the reviewed security paths, including the migration history, frontend, and twelve original AUTH test files. Added six published security test files and their model helper. The seventh published test requires the FND job runner and the ORD job manifest. It ran in a separate fixture composition and remains preserved at the pinned source revision. The absence of JOB-FND-001 on this branch and the empty ADM-owned landing route observed after successful browser admin login leave completion open.


## 2026-12-23 — AUTH-005 integration closeout

Composed the existing FND job runner and the limited ADM-owned protected landing approved in ADM-DEC-005. The landing checks the live admin session, offers sign-in recovery and invokes the existing admin logout endpoint. Branch-local unit, security integration, production wiring, browser, real MySQL cleanup, lint, build and documentation checks passed. The isolated consumer regression passed 63/63. AUTH is 5/5 and merge-ready. Planned local completion subject `test(AUTH-005): enforce authentication security`.


## 2026-12-23 — AUTH merged into local main

Merged verified AUTH integration `f0b7d80` into main `6e5cbbf` after user authorization. Kept main's nested manifest mounts, storage context, and customer projections while integrating the AUTH client and regression evidence. The merged tree passed the full local gate. AUTH 5/5 is complete on local main. See the merge verification in the delivery matrix.


## 2026-11-04 — CAT-003 guard consumer handoff

CAT-DEC-006 approves transfer of the existing unmodified fixed-scope AUTH guard/test into work/CAT-backend, with SHA-256 equality observed against original AUTH files. CAT consumes existing cookie/session factories and Origin boundary. No original AUTH checkout edit, auth policy change, task acceptance change or full AUTH-005 merge/security completion claim.

## Administrator account settings plan

DEC-009 records the approved documentation scope. AUTH-006, AUTH-011 and AUTH-012 cover the API, dashboard account page and integration verification. Implementation and acceptance checks are pending.

Documentation review confirmed the three task mappings and API operations. The prescribed documentation validator could not run because its script is missing from the configured path.

API-AUTH-003 contract freeze on `feature/AUTH-integration`. The standalone `prd-to-ai-project/scripts/validate_project_docs.py` from the supplied archive reported 11 missing references before correction and passed with exit 0 after correction. AUTH-006, AUTH-011 and AUTH-012 remain `not-started`.
