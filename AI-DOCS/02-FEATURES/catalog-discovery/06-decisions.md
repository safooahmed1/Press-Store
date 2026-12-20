# Decisions — Catalog and Discovery

## CAT-DEC-001 — Boolean variant availability and historical-safe deletion

- **Status:** `approved`
- **Date:** 2026-10-18
- **Decision:** Represent each purchasable color/size pair as a unique variant with boolean availability and no quantity; remove products from purchase without destroying order snapshots.
- **Rationale:** Directly implements the PRD's no-stock rule and history requirement.
- **Alternatives:** Numeric stock, independent color/size lists, destructive order-linked deletes.
- **Consequences:** CART/ORD must always call READ-CAT-001 before checkout; public reads hide removed options.
- **Affected contracts/tasks:** CAT-001–CAT-006; READ-CAT-001; CART and ORD consumers.

## CAT-DEC-014 — Public frontend baseline and action-ID correction

- **Status:** `approved` for the initial CAT-004 public frontend baseline; full feature integration remains open.
- **Date:** 2026-12-20
- **Decision:** Freeze `catalog-add-to-cart` for UI-CAT-001 instead of the dotted name, preserving the existing payload and CART ownership. Freeze the implemented inclusive final-discounted-price interpretation and the public-read baseline in CAT contracts §3 for CAT-004.
- **Rationale:** APP-FND-001 rejects periods in action IDs. The existing public catalog repository already filters on exact final discounted unit price; this interpretation is not attributed to the PRD.
- **Acknowledgement:** The user approved proceeding in response to the explicit request for BE/FE owner acknowledgement or authority to approve on their behalf. This is recorded as user-provided approval; no separately named BE or FE signoffs are claimed.
- **Baseline exception:** The user requested a bounded CAT integration preparation branch from `main` at `6e5cbbf`, although FND/AUTH formal integration gates remain open. Existing `origin/work/CAT-backend` was developed on a different baseline; no same-parent history or merge is claimed. This preparation does not waive any feature, hosting, release, or live-integration gate.
- **Compatibility and consumers:** CAT-004 emits UI-CAT-001 and CART-003 registers it; both must use the corrected name and contract fixtures. HOME consumes catalog projections; CART and ORD consume CAT availability/pricing contracts. No published frontend handler is asserted to exist. `API-CAT-002` and CAT's internal consumer contracts are not frozen by this preparation.
- **Outstanding:** CAT-004 must add contract fixtures and complete its own UI checks. Reconcile the complete backend branch history before lane integration. Live API and cross-feature checks remain mandatory integration gates, not prerequisites for starting the fixture-backed FE task. No live verification is claimed.
- **Provenance:** `origin/Back-end` CAT-DEC-003 defines exact money rounding, CAT-DEC-005 records the original final-price disposition, and CAT-DEC-007/008 record user-accepted CAT-002/003 tracking and their checkpoints. Their full historical records remain on that branch and have not been replaced by this preparation.

## CAT-DEC-015 — Admin catalog frontend baseline freeze

- **Status:** `approved` for the initial CAT-005 admin frontend baseline; CAT-005 implementation, CAT-006 live integration, and full feature acceptance remain separate.
- **Date:** 2026-12-20
- **Decision:** Freeze the `API-CAT-002` admin request, response, multipart, pagination, validation, error, and authorization details in CAT contracts §3 for CAT-005 fixture-backed frontend work. This is an implementation-baseline freeze, not a new PRD requirement; A-022 records the implementation bounds.
- **Rationale:** CAT-005 needs canonical admin DTOs/protocols before fixtures and forms can be built. The existing accepted CAT-003 admin implementation already defines the transport and shapes; this task records them without changing server behavior or creating a new API surface.
- **Acknowledgement:** The user explicitly directed completion of the contract-preparation task so CAT-005 can start. This records user authorization for the baseline freeze; no separately named BE or FE owner signoff is claimed.
- **Provenance:** The frozen baseline matches the admin implementation present on `work/CAT-frontend` baseline `f84a151` (introduced with `6e5cbbf`). `multipart.js`, `admin-catalog.js`, `admin-input.js`, and `catalog-input.js` are byte-identical to accepted CAT-003 checkpoint `a6603ca`; later changes to `admin-routes.js` and `repositories/admin-catalog.js` are guard placement, curation-revision, image-preservation, and internal product-count additions that do not change the frozen API shapes. Full backend history remains on its own branch; no merge or history rewrite is claimed.
- **Compatibility and consumers:** CAT-005 must build its production adapter and contract fixtures against this baseline and keep fixtures test/development-only. CAT-006 owns real API, MySQL/storage, security, responsive browser, and cross-feature verification. Existing public `API-CAT-001`/`UI-CAT-001` behavior under CAT-DEC-014 is unchanged.
- **Outstanding:** CAT-005 UI implementation and fixture checks; CAT-006 live integration and feature gates; backend history reconciliation before lane integration. No live API, browser, storage, or CAT-005 completion is claimed here.

## CAT-DEC-016 — Bounded CAT-005 route registration

- **Status:** `approved` by the user on 2026-12-20.
- **Decision:** In addition to `src/features/catalog/admin/**`, CAT-005 may edit `src/features/catalog/manifest.js` solely to register CAT-owned admin routes. This makes the authorized pages reachable through the existing feature route discovery seam.
- **Boundary:** No edits to router composition, shared UI or admin shell internals, authentication, backend, or other feature source. Admin-wide navigation composition remains ADM-owned. The CAT-005 API contract and CAT-006 live integration gate are unchanged.
