# Acceptance Criteria — Catalog and Discovery

## 1. Completion Rule

The feature is not complete until every required criterion passes and has evidence.

## 2. Criteria

### AC-CAT-001 — Catalog data and availability are canonical

- **Requirements:** `REQ-CAT-001`, `REQ-CAT-002`, `REQ-CAT-003`, `REQ-CAT-004`, `REQ-CAT-005`, `REQ-CAT-006`
- **Given:** valid and invalid product/image/variant inputs
- **When:** admin CRUD and public reads execute
- **Then:** image limits, money, unique pairs, references, and boolean availability are enforced and public options are purchasable only
- **Negative/edge behavior:** no stock count or unavailable purchase option is exposed
- **Evidence:** schema/service/API tests
- [ ] Passed

### AC-CAT-002 — Shop and detail support required discovery only

- **Requirements:** `REQ-CAT-007` through `REQ-CAT-015`, `REQ-SCOPE-006`, `REQ-SCOPE-016`, `REQ-SCOPE-020`
- **Given:** a varied catalog
- **When:** users browse, combine each supported filter, and open details
- **Then:** correct paginated results, prices, gallery, selectors, quantity, and Add to Cart render responsively
- **Negative/edge behavior:** no Buy Now, global search, availability filter, sort, recommendation, or wishlist appears
- **Evidence:** API filter matrix and UI tests/manual responsive evidence
- [ ] Passed

### AC-CAT-003 — Admin CRUD is safe and complete

- **Requirements:** `REQ-CAT-016`, `REQ-CAT-017`, `REQ-CAT-018`, `REQ-CAT-019`, `REQ-CAT-020`
- **Given:** an authenticated admin
- **When:** products, variants, categories, and brands are created, updated, removed, or viewed
- **Then:** standard REST behavior, authorization, storage compensation, reference conflicts, and history preservation work
- **Negative/edge behavior:** customer/anonymous mutations fail and concurrent invalid updates do not partially persist
- **Evidence:** admin API/UI integration suite
- [ ] Passed

## 3. Cross-Feature Scenarios

HOME uses CAT projections/flags, CART uses read/price/availability contracts, and ORD revalidates/snapshots through CAT without direct table writes.

## 4. Security and Permission Scenarios

Public reads expose safe fields; all mutations require admin; upload attacks fail; arbitrary filters/SQL input are not accepted.

## 5. Failure and Recovery Scenarios

Database/storage failure, deleted deep link, stale edit conflict, referenced classification deletion, and unavailable variant all produce stable recovery behavior.

## 6. Accessibility and Responsive Scenarios

Gallery controls, filter drawer, selector labels/states, price semantics, admin forms, and mobile product grids are keyboard/responsive tested.

## 7. Feature Verification Commands

| Check | Command/Procedure | Required | Expected Result |
|---|---|---|---|
| Unit | `npm run test -- catalog` | yes | money/variant/schema logic passes |
| Integration | `npm run test:integration -- catalog` | yes | public/admin/filter/upload cases pass |
| UI | catalog component tests plus responsive filter/gallery procedure | yes | Required states usable |
| Lint/build | `npm run lint && npm run build` | yes | Exit 0 |


## 2026-11-04 — CAT-001 partial evidence

Schema/domain coverage is recorded in verification-matrix's CAT-001 appendix. Public/admin HTTP and UI/consumer acceptance remain later tasks; no feature Passed checkbox is checked. Original required documentation validator is unavailable, BLOCKED / NOT RUN. This does not waive the completion rule.


## 2026-11-04 — CAT-002 partial evidence

API filter matrix, safe product/classification/detail DTOs, unavailable/deleted behavior, SQL-injection literal handling, bounded query count and failure boundaries are covered by the CAT-002 verification appendix. Full UI/admin/cross-feature acceptance remains unrun; all feature Passed boxes remain unchecked. Original required documentation validation remains BLOCKED / NOT RUN.


## 2026-11-04 — CAT-003 backend acceptance evidence only

Backend admin HTTP/MySQL/upload/version/security scenarios are observed in the CAT-003 verification appendix. This supplies backend portions of AC-CAT-001/003; required frontend/admin/browser/cross-feature acceptance and hosting/recovery gates remain unrun. All feature Passed boxes remain unchecked; mandatory original documentation validation is still BLOCKED / NOT RUN.

## 2026-11-04 — Current accepted task status

CAT-DEC-007 records user acceptance of CAT-002/CAT-003 for task tracking (2/6 total, BE 2/3); CAT-001 remains blocked. This supersedes earlier current status statements only, not evidence or requirements. No feature acceptance checkbox is checked; original docs validation BLOCKED / NOT RUN, full feature status in-progress, not merge-ready or release-verified. Both accepted implementations remain uncommitted.

## 2026-11-27 — SEC-02 bounded acceptance overlay

Required: unknown COMMIT/rollback outcomes preserve all potentially referenced image files; confirmed rollback and pre-transaction failures compensate; acknowledged success retains current cleanupPending/HTTP/security behavior; focused/offline and separately approved disposable-MySQL regressions plus independent review pass. Existing feature acceptance boxes are unchanged. SEC-02 full integration acceptance remains pending.
