# Backlog — Persistent Cart

## Task Status Values

`not-started` · `in-progress` · `blocked` · `done`

## Ordered Tasks

| Order | Task ID | Parent/Sub-feature | Workstream | Summary | Requirement IDs | Depends On | Owned Paths | Verification | Status | Branch | Commit Ref | Evidence |
|---:|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | CART-001 | CART/core-api | WS-CART-BE | Add persistent cart schema and self-owned CRUD API | REQ-CART-001, REQ-CART-002, REQ-CART-003 | FND-002/FND-003, AUTH-AUTH-001, READ-CAT-001 | `server/src/features/cart/**`; bounded CAT service/repository/tests under CAT-DEC-012 | migration/API/isolation tests | `done` | `work/CART-backend` | `e0cff5a` (local backend closeout) | 2026-12-27: Node 24.24.0 and MySQL 8.4.11; focused unit 12/12, focused integration 21/21, full unit 179/179, full integration 129/129, lint/build/docs validator pass. See verification matrix. |
| 2 | CART-002 | CART/integrity | WS-CART-BE | Implement current price/availability readiness and transactional order handoff | REQ-CART-003, REQ-CART-004, REQ-CART-005 | CART-001, CAT-006; early development exception CART-DEC-005 | CART checkout service/repository/tests; bounded CAT-DEC-013 owner read/tests; consumer documentation only | CAT integration/concurrency tests | `done` | `work/CART-backend` | `42b2e99` (local backend closeout) | 2026-12-27: Node 24.24.0 and MySQL 8.4.11; focused unit 13/13, focused integration 13/13, full unit 179/179, full integration 129/129, lint/build/docs validator pass. See verification matrix. |
| 3 | CART-003 | CART/UI | WS-CART-FE | Build responsive Cart UI and exported add-to-cart adapter consumed by CAT's frozen extension slot | REQ-CART-001, REQ-CART-003, REQ-CART-004 | CART-001, CART-002, UI-003, CAT-004 | `src/features/cart/**` only | component/responsive tests | `done` | `work/CART-frontend` | `9fa1801` | Frontend checks pass, including the first add from Product Details against real Express and disposable MySQL after FND follow-up `a1bd92f`. See verification matrix. |
| 4 | CART-004 | CART/verification | WS-CART-INT | Complete persistence, isolation, stale variant, and concurrency verification | REQ-CART-002, REQ-CART-004 | CART-001–CART-003 | CART tests/docs | full cart integration/build | `done` | `feature/CART-integration` | `5f05f20` | Both lanes integrated at `2d9ab52`. Live browser, actual MySQL/Express, and CART/CAT/ORD regression passed. See verification matrix. |

## DEC-008 Effective Delivery Overlay

| Lane | Workstream | Effective Tasks | Effective Branch | Integration Rule |
|---|---|---|---|---|
| BE | WS-CART-BE | CART-001–CART-002 | `work/CART-backend` | Persistence/readiness/concurrency contracts pass. |
| FE | WS-CART-FE | CART-003 | `work/CART-frontend` | Complete Cart capability and CAT adapter against frozen fixtures if necessary. |
| INT | WS-CART-INT | CART-004 | `feature/CART-integration` | Real persistence/isolation/stale-variant/build gate passes. |

The ordered-task rows above and this lane summary are the canonical DEC-008 assignments; earlier planned assignments remain recoverable in Git history.

## Blockers

| Task ID | Blocker | Owner/Decision Needed | Next Action |
|---|---|---|---|
| CART-003 | Resolved. FND action registration and the first add directly from Product Details passed. | None | Verified again during CART-004. |

## Completion Summary

- **Completed:** 4/4
- **Next ready task:** None.
- **Feature status:** `complete`

## 2026-12-27 — CART complete on local main

Merge `3e85587` integrated `5f05f20` into local main. The post-merge gates passed.
See the delivery verification matrix for evidence.
