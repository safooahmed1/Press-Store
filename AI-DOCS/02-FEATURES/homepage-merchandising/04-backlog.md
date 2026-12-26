# Backlog — Homepage Merchandising

## Task Status Values

`not-started` · `in-progress` · `blocked` · `done`

## Ordered Tasks

| Order | Task ID | Parent/Sub-feature | Workstream | Summary | Requirement IDs | Depends On | Owned Paths | Verification | Status | Branch | Commit Ref | Evidence |
|---:|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | HOME-001 | HOME/core-api | WS-HOME-BE | Add hero/banner schema, public/admin APIs, and CAT curation orchestration | REQ-HOME-002, REQ-HOME-003, REQ-HOME-004, REQ-HOME-005, REQ-HOME-007, REQ-HOME-009 | CAT-003 contract, FND-004, AUTH guard | `server/src/features/homepage/**` | migration/API/limit tests | `done` | `work/HOME-backend` | Implementation checkpoint `2ef9a4e`; closeout subject `docs(HOME-001): record verified homepage backend closeout` | 2026-12-26 verification matrix: 15 focused, 168 unit, 105 integration; lint, build and original docs validator passed. |
| 2 | HOME-002 | HOME/public-ui | WS-HOME-FE | Build ordered responsive homepage with Swiper and catalog navigation | REQ-FND-009, REQ-HOME-001, REQ-HOME-002, REQ-HOME-005, REQ-HOME-006, REQ-HOME-008, REQ-HOME-009 | HOME-001, CAT-002, UI-003 | `src/features/homepage/public/**`, HOME-owned client manifest and Swiper dependency entries | component/a11y/responsive tests | `done` | `work/HOME-frontend` | `feat(HOME-002): build the public homepage` | 5 component/API checks, 314 unit checks, and real Chrome/Swiper against the built app and disposable MySQL. See verification matrix for viewport and interaction evidence. |
| 3 | HOME-003 | HOME/admin-ui | WS-HOME-FE | Build unified admin Homepage management area | REQ-HOME-003, REQ-HOME-004, REQ-HOME-005, REQ-HOME-006, REQ-HOME-007, REQ-HOME-009, REQ-HOME-010 | HOME-001, UI-004 | `src/features/homepage/admin/**` and the HOME manifest | admin UI/form tests | `done` | `work/HOME-frontend` | `feat(HOME-003): build homepage administration` | 7 frontend checks, 321 unit tests, 10 HOME HTTP integration tests and live Chrome verification. See delivery verification matrix. |
| 4 | HOME-004 | HOME/verification | WS-HOME-INT | Complete limits, ordering, CAT integration, security, and visual verification | REQ-HOME-010 | HOME-001–HOME-003 | HOME tests/docs | full homepage suite/build | `done` | `feature/HOME-integration` | `test(HOME-004): verify homepage limits and ordering` | 27 focused HOME tests, 321 unit and 134 post-merge integration tests, live Chrome public/admin/CAT flows and WCAG A/AA main-content checks. See verification matrix. |

## DEC-008 Effective Delivery Overlay

| Lane | Workstream | Effective Tasks | Effective Branch | Integration Rule |
|---|---|---|---|---|
| BE | WS-HOME-BE | HOME-001 | `work/HOME-backend` | Homepage API/limits/orchestration checks pass. |
| FE | WS-HOME-FE | HOME-002–HOME-003 | `work/HOME-frontend` | Public Homepage and admin Homepage are two complete reviewable capabilities; fixtures may stand in for a delayed API. |
| INT | WS-HOME-INT | HOME-004 | `feature/HOME-integration` | Real API ordering, limits, navigation, security, visual, and build gates pass. |

The ordered-task rows above and this lane summary are the canonical DEC-008 assignments; earlier planned assignments remain recoverable in Git history.

## Blockers

| Task ID | Blocker | Owner/Decision Needed | Next Action |
|---|---|---|---|
| None | HOME-004 completed on the local integration branch. | HOME integration owner | Feature merge into main requires explicit authorization. |

## Completion Summary

- **Completed:** 4/4
- **Next ready task:** None in HOME.
- **Feature status:** `merge-ready`

## 2026-11-06 — HOME-001 backend implementation

Approved HOME-DEC-002/CAT-DEC-011 provide local hero/banner/public/admin APIs and atomic CAT selection orchestration, reusing already approved FND/CAT seams only. Existing CAT/SET work remains untouched in separate worktrees; no frontend/source publication/next task. Formal completion blocked on original docs validation, HOME 0/4. Exact actual verification and limits are recorded in HOME-001 appendix.

## 2026-12-26 — HOME-001 backend completion

The original documentation validator is available and passed. The backend rerun verified the existing implementation checkpoint. The dated verification-matrix entry records the commands and results.
