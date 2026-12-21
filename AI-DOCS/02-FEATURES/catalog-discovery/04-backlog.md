# Backlog — Catalog and Discovery

## Task Status Values

`not-started` · `in-progress` · `blocked` · `done`

## Ordered Tasks

| Order | Task ID | Parent/Sub-feature | Workstream | Summary | Requirement IDs | Depends On | Owned Paths | Verification | Status | Branch | Commit Ref | Evidence |
|---:|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | CAT-001 | CAT/domain | WS-CAT-BE | Add catalog schema, money/discount, image, variant, and classification services | REQ-CAT-001, REQ-CAT-002, REQ-CAT-003, REQ-CAT-006, REQ-CAT-017, REQ-CAT-018 | FND-002, FND-004 | CAT server migrations/services | migration/unit tests | `blocked` | `work/CAT-backend` | Checkpoint `2c6bb4f`; see `origin/Back-end` CAT-DEC-002 | Backend record reports code checks passed; original validator was unavailable at that time; completion not claimed. |
| 2 | CAT-002 | CAT/public-api | WS-CAT-BE | Implement paginated public list/detail/classification APIs and five filters | REQ-CAT-005, REQ-CAT-009, REQ-CAT-010, REQ-CAT-011, REQ-CAT-012, REQ-CAT-013, REQ-CAT-015, REQ-CAT-019 | CAT-001, FND-003 | CAT public routes/repos | filter/API tests | `done` | `work/CAT-backend` | Checkpoint `43ebb11`; accepted by user under `origin/Back-end` CAT-DEC-007/008 | Backend record reports 161 unit and 95 integration checks plus lint/build/diff; task tracking accepted despite unresolved validator and formal dependency gates. No fresh backend test claimed. |
| 3 | CAT-003 | CAT/admin-api | WS-CAT-BE | Implement admin catalog CRUD, uploads, variants, flags, and safe deletion | REQ-CAT-004, REQ-CAT-016, REQ-CAT-017, REQ-CAT-018, REQ-CAT-019 | CAT-001, AUTH-AUTH-002, STO-FND-001 | CAT admin routes/services | admin/upload/conflict tests | `done` | `work/CAT-backend` | Checkpoint `a6603ca`; accepted by user under `origin/Back-end` CAT-DEC-007/008 | Backend record reports 161 unit and 95 integration checks plus lint/build/diff; task tracking accepted despite unresolved validator and formal dependency gates. No fresh backend test claimed. |
| 4 | CAT-004 | CAT/storefront | WS-CAT-FE | Build Shop/Product Details with required filters, variants, gallery, and exclusions | REQ-CAT-007, REQ-CAT-008, REQ-CAT-009, REQ-CAT-010, REQ-CAT-011, REQ-CAT-012, REQ-CAT-013, REQ-CAT-014, REQ-SCOPE-006, REQ-SCOPE-008, REQ-SCOPE-009, REQ-SCOPE-016 | CAT-002, UI-002 | `src/features/catalog/shop/**`, `product/**` | component/responsive tests | `done` | `work/CAT-frontend` | `feat(CAT-004): build storefront catalog experience` | Fixture-backed component, accessibility and responsive checks; production HTTP adapter. Original evidence in verification-matrix §21 and regression rerun in §24. |
| 5 | CAT-005 | CAT/admin-ui | WS-CAT-FE | Build responsive product/category/brand lists and forms | REQ-CAT-004, REQ-CAT-016, REQ-CAT-017, REQ-CAT-018 | CAT-003, UI-004 | `src/features/catalog/admin/**`; CAT route registration only in `src/features/catalog/manifest.js` under CAT-DEC-016 | UI/admin form tests | `done` | `work/CAT-frontend` | `feat(CAT-005): build admin catalog experience` | Original fixture-backed delivery in verification-matrix §23. Authorization correction and storefront regression passed in §24; correction subject `fix(CAT-005): guard admin catalog screens and handle expired sessions`. AUTH manifest compatibility correction planned as `fix(CAT-005): discover only the AUTH route manifest`; see verification-matrix §25. Live integration remains CAT-006. |
| 6 | CAT-006 | CAT/integrity | WS-CAT-INT | Freeze availability contract and complete catalog cross-feature/security suite | REQ-CAT-020, REQ-FND-020, REQ-SCOPE-020 | CAT-002–CAT-005 | CAT tests/contracts | full catalog integration/build | `not-started` | `feature/CAT-integration` | — | — |

## DEC-008 Effective Delivery Overlay

| Lane | Workstream | Effective Tasks | Effective Branch | Integration Rule |
|---|---|---|---|---|
| BE | WS-CAT-BE | CAT-001–CAT-003 | `work/CAT-backend` | Domain/public/admin API checks pass before merge to integration. |
| FE | WS-CAT-FE | CAT-004–CAT-005 | `work/CAT-frontend` | Complete Shop/Product/Admin capabilities against frozen CAT fixtures when needed. |
| INT | WS-CAT-INT | CAT-006 | `feature/CAT-integration` | Real API, availability, security, consumer, and build gates pass. |

The ordered-task rows above and this lane summary are the canonical DEC-008 assignments; earlier planned assignments remain recoverable in Git history.

## Blockers

| Task ID | Blocker | Owner/Decision Needed | Next Action |
|---|---|---|---|
| CAT-006 | Existing CAT backend branch has a different development base; full history, live API and consumer integration remain open. | CAT integration owner | Reconcile the histories and run the live integration gate after the lanes are ready. |

## Completion Summary

- **Completed:** 4/6: CAT-002/003 by user acceptance on `origin/Back-end`, CAT-004/005 locally against fixtures; CAT-001 remains blocked.
- **Next ready task:** None in the requested CAT FE lane. CAT-006 is the separate live integration task and awaits its prerequisites and user authorization.
- **Feature status:** `in-progress`; no feature acceptance or integration gate is complete.

### 2026-12-20 — CAT frontend baseline preparation

The backend rows above reconcile task tracking from `origin/Back-end`: CAT-DEC-007 records CAT-002/003 as done by user acceptance and CAT-001 as blocked; the detailed history and original test evidence remain there. CAT-DEC-014 records the initial public API/action-ID freeze for CAT-004 and the outstanding integration gates; CAT-DEC-015 records the CAT-005 admin frontend baseline freeze. No new CAT task or feature acceptance is promoted by these documentation tasks.

| Preparation Task | Lane | Status | Planned Commit | Evidence |
|---|---|---|---|---|
| DOCS-CAT-001 | INT contract preparation | `done` | `docs(DOCS-CAT-001): freeze catalog frontend contracts` | User approval and scope in CAT-DEC-014; documentation validator, action registry, source comparison and lint evidence in verification-matrix §20. This preparation is not one of the six CAT feature tasks. |
| DOCS-CAT-002 | INT contract preparation | `done` | `docs(DOCS-CAT-002): freeze catalog admin frontend contract` | User direction and scope in CAT-DEC-015/A-022; documentation validator, source comparison, lint, and whitespace evidence in verification-matrix §22. This preparation is not one of the six CAT feature tasks. |
