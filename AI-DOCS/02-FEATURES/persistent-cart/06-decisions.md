# Decisions — Persistent Cart

## CART-DEC-008 — Bound the CART upgrade fixture to its historical migration

- **Status:** `approved by user`
- **Date:** 2026-11-07
- **Decision:** Correct the CART upgrade test after SET discovery reproduced
  `MIGRATION_OUT_OF_ORDER`. The source fixture uses the migration list before the initial CART
  SQL. The target and repeat use the list through that same SQL, excluding later features.
- **Scope:** Test-only correction on `work/CART-backend`. This supersedes the earlier instruction
  to leave that specific test untouched. Runtime code, migration SQL, public contracts, integration
  gates, and feature acceptance are unchanged.
- **Publication:** User authorized publication of the test correction and its evidence on
  `work/CART-backend`. Planned checkpoint subject: `test(CART-001): isolate the cart migration upgrade fixture`.

## CART-DEC-005 — Approved early CART-002 development and handoff contract

- **Status:** `approved`
- **Date:** 2026-11-06
- **Decision:** User approved developing CART-002 against the existing verified local CART-001
  and CAT read baseline despite CART-001's missing-validator gate and unfinished CAT-006.
  Approve CAT-DEC-013's locking read and the CART/ORD consumer contract coordination below.
- **Consequences:** Development dependency exception only. Preserve all existing uncommitted
  CART-001 work on work/CART-backend, feature/task acceptance and original validation gates.
  No FE, ORD implementation, schema migration, platform/dependency change, commit/checkpoint,
  push, merge or deployment is implied. Only fresh disposable MySQL fixtures may be used.
- **Affected contracts/tasks:** READ-CART-001, CMD-CART-001, READ-CAT-001; CART-002. Canonical
  callable shape, transaction lifetime, exact totals and error semantics are in technical contracts §16.

## CART-DEC-004 — Resume real CAT linking and backend activation

- **Status:** `approved`
- **Date:** 2026-11-06
- **Decision:** User selected item 1 from the remaining-work list, authorizing the bounded
  CAT-DEC-012 batch service amendment, CART manifest wiring and migration registration.
  Preserve prior independent work on work/CART-backend and all historical evidence.
- **Consequences:** Supersedes CART-DEC-003's linking stop for CART-001 only. Move the unchanged
  staged SQL into migrations/, reconcile only CAT's migration-upgrade fixture prefix, and
  verify real CAT price/availability projections and customer CRUD through the discovered app.
  No existing application DB or server/.env use. Only newly created disposable MySQL fixtures.
  Original documentation validation is still required; no completion/commit gate is waived.
- **Affected contracts/tasks:** API-CART-001, READ-CAT-001, CART-001. CART-002, FE and INT remain untouched.

## CART-DEC-001 — Persistent cart with current-price projection

- **Status:** `approved`
- **Date:** 2026-10-18
- **Decision:** Persist selected variant/quantity and cached current applicable price, but recalculate through CAT on cart reads and order creation; do not reserve/decrement stock.
- **Rationale:** Matches persistent-cart and no-numeric-stock requirements while preventing stale checkout.
- **Alternatives:** Guest/localStorage cart, locked prices, inventory reservation.
- **Consequences:** CAT must be available for readiness and ORD revalidates transactionally.
- **Affected contracts/tasks:** CART-001–CART-004; READ-CART-001; READ-CAT-001.


## CART-DEC-002 — Approved local backend baseline, bounds and version policy

- **Status:** `approved`
- **Date:** 2026-11-06
- **Decision:** User approved the proposed CART-001 backend start from published CAT checkpoint
  `a6603ca5f2b5eb54b75e530906cee42821ec371e`, quantity 1–99 per variant, at most 100 lines,
  duplicate-variant quantity merging within that limit, and current cart version on every mutation.
- **Rationale:** Define the documented but previously unspecified quantity/line bounds and prevent lost updates.
- **Consequences:** Only CART-001 is selected. No downstream task, FE, release gate or remote write is authorized.
  This authorizes local development against the snapshot, not a frozen integration baseline or CAT-006 waiver.
- **Affected contracts/tasks:** API-CART-001; CART-001. CART-002 remains separately gated.

## CART-DEC-003 — Independent development only; real CAT integration stopped

- **Status:** `approved`
- **Date:** 2026-11-06
- **Decision:** In response to the proposed CAT batch-read owner/consumer amendment, the user explicitly
  chose “نفّذ الجزء المستقل واترك الربط متوقفًا” (implement the independent portion and leave linking stopped).
  Do not change CAT owner source/contracts/tests or claim approval for the proposed batch export.
- **Rationale:** Existing requireAvailableVariant reads one available variant only; it cannot satisfy the
  documented bounded batch projection of retained unavailable items using the consumer transaction.
- **Consequences:** CART factories have an explicit unresolved dependency, with no manifest, production mock
  or direct CAT SQL. Tests may inject contract-shaped projections while testing real CART persistence/AUTH.
  Stage SQL under schemas/ outside automatic discovery while stopped. Its persistent-cart feature-name
  prefix sorts after CAT under the unchanged migration runner; activation and CAT upgrade-fixture
  reconciliation are later integration work. CART-001 cannot be completed or committed as complete.
- **Affected contracts/tasks:** API-CART-001 consumer development; READ-CAT-001 linking remains unapproved;
  CART-001 incomplete, CART-002 and all FE/INT tasks untouched.


## CART-DEC-006 — User-authorized CART checkpoint publication

- **Status:** `approved`
- **Date:** 2026-11-06
- **Decision:** User explicitly requested following delivery documentation and uploading the current
  CART backend work to GitHub. Authorize separate preservation checkpoints for CART-001 and CART-002
  on work/CART-backend and a normal non-force push to origin/work/CART-backend.
- **Planned subjects:** chore(CART-001): checkpoint verified persistent cart APIs;
  chore(CART-002): checkpoint verified transactional cart handoff.
- **Consequences:** This supersedes earlier no-checkpoint/no-push instructions only for preservation.
  Both tasks remain blocked for their documented gates; no fabricated completion commit, validator
  pass or feature readiness. Preserve current code, task separation and unrelated worktrees.
  Retain observed verification evidence; no code check rerun is claimed for documentation/Git-only work.
  The documented PR merge target is feature/CART-integration, which is not a ready local integration
  baseline. Branch publication does not create that baseline or authorize main/alternate-target
  integration. A later remote integration must use the required PR and exact approved target.
  No merge, deployment, release, new task or remote repository creation.
- **Affected tasks:** CART-001, CART-002 checkpoints only. Report actual hashes/push evidence after
  execution; do not add a circular follow-up commit to store its own hash.

## SEC-01 fixture-only compatibility correction

User explicitly approved correcting the single CART test fixture on codex/sec-01-auth-abuse, baseline9e1a283ee51ef325ea9a8b390c105faa4e4960f3. This is a scoped exception allowing only cart-catalog-live.integration.test.js plus evidence documentation; no application/AUTH/other-feature implementation change or integration execution. The five-case suite shares one app/limiter/TCP peer. It registered2+1+1+1 customers before the final persistence case requested a sixth, correctly receiving429 under AUTH-DEC-012.

Reuse the first case's second customer, whose cart remains empty, for final persistence. Explicitly assert empty items/version1 before adding. Fall back to normal registration if the first case was filtered out. This reduces full-suite registration demand to5 without counter resets, quota changes, direct database provisioning or bypassing authentication. Existing real logout/revoked-cookie/login/pool-recreation/restart/final-equality assertions remain unchanged. Dedicated AUTH sixth-registration429 regressions remain byte-for-byte unchanged.

Offline verification and independent read-only review pass, but actual CART persistence execution requires a separately approved live rerun. Backend acceptance remains BLOCKED; no task/feature/full AUTH-005/Lane C/production closure or commit/merge/push/deployment is authorized. No SEC-02/SEC-03 work.

## 2026-11-30 — Public candidate disposition

Earlier pending/authorization statements above are historical. The accepted source now has the prior verified24/26/225 integration gates; see the public SEC-03 report derivatives and delivery security-publication attestation. No raw archive is included. The new candidate requires separate validation-exception and publication approval; no done/merge-ready or production gate is promoted.
