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


## CAT-DEC-002 — Bounded CAT-001 backend development baseline

- **Status:** approved by user, 2026-11-04.
- **Decision:** Following the preflight proposal, the user approved creating `work/CAT-backend` in a separate worktree from backend checkpoint `7e3ca00152afc3181a1ae2eaf3beff9f7888b6f1`, rather than waiting for the normally required frozen CAT integration baseline. This exception authorizes CAT-001 only.
- **Dependencies:** FND-002/FND-004 implementation is present; user acceptance for downstream work is recorded in FND-DEC-007/008. No AUTH-005 guard is needed by this domain-only task. AUTH task-tracking acceptance is not full integration/release evidence.
- **Boundaries:** Original AUTH uncommitted changes and stashes stay in their existing checkout. No cherry-pick, merge, frontend modification, remote write or dependency installation. Full CAT API/consumer freeze and normal lane integration remain required before parallel FE work and integration. No completion/validator gate is waived.

## CAT-DEC-003 — Exact percentage precision and unit-price rounding

- **Status:** approved by user, 2026-11-04.
- **Decision:** Discount percentages support at most two decimal places in [0,100]. Compute the final unit price from integer EGP minor units, rounding half a minor unit upward once per unit. Use integer basis points and BigInt intermediates, never floating-point money multiplication.
- **Example:** 101 minor units at 50% gives 51; 400000 at 20% gives 320000. Zero and 100% discounts are valid.
- **Representation:** Existing JSON `priceMinor` numeric contract requires positive safe integers, capped at Number.MAX_SAFE_INTEGER. SQL uses BIGINT with the same bound; returned BIGINT identifiers remain strings. Percent input may be an ordinary number or canonical decimal string; internal persisted value is a two-place decimal string.
- **Consumers:** CAT owns the rule; HOME/CART/ORD must use canonical price/availability services as their tasks land. No existing consumer implementation or DTO changed in this task.


## CAT-DEC-004 — CAT-002-only early development exception

- **Status:** approved by user, 2026-11-04.
- **Decision:** The user approved beginning CAT-002 against verified/published CAT-001 checkpoint `2c6bb4fb5f18ab8cb278a7510b93a5f3641da829` despite original missing documentation validation. FND-003 HTTP runtime is present and accepted for downstream work. Continue only on work/CAT-backend.
- **Limits:** CAT-001 stays blocked; no acceptance/validator waiver or CAT-003 authorization. CAT-002 owns only CAT public read routes, query validation, repository/service, manifest, tests and documentation. No frontend, AUTH source, new dependency/migration, application database/env access, commit/push/merge/deployment is authorized. The earlier frozen-baseline exception remains bounded; no full BE/FE integration freeze is claimed.

## CAT-DEC-005 — Public price-filter implementation disposition

- **Status:** recorded implementation disposition after user-directed continuation, 2026-11-04; not a quoted PRD requirement or a claim that the user selected a price option explicitly.
- **Context:** PRD §9 names a price filter without specifying base versus final price. The assistant proposed final discounted unit price and asked for confirmation; the user's subsequent instruction was to execute the requested work. The assistant explicitly stated it would proceed with that proposal before implementation.
- **Implementation:** Inclusive minPriceMinor/maxPriceMinor apply to final discounted unit price using CAT-DEC-003 rounding. SQL uses exact DECIMAL/integer arithmetic matching the BigInt service calculation, including zero-price 100% discounts. No floating-point money computation. Base price remains priceMinor in the DTO.
- **Boundary:** This disposition is visible for owner review before CAT contract freeze/consumer integration; it is not attributed to the PRD or silently represented as a separately approved financial policy. Any owner-directed change must update the canonical predicate, tests and consumer references consistently. No existing consumer code is changed here.


## CAT-DEC-006 — CAT-003 early start and approved bounded shared amendments

- **Status:** approved by user, 2026-11-04.
- **Authorization:** User requested CAT-003, then approved the preflight proposal covering early development despite CAT-001's blocked validator gate, transfer of the existing AUTH admin guard, bounded FND storage-context wiring, one trusted multipart parser dependency, and an additional CAT coordination migration for concurrent max-eight merchandising updates.
- **Baseline:** work/CAT-backend at published CAT-001 checkpoint 2c6bb4fb5f18ab8cb278a7510b93a5f3641da829, preserving verified uncommitted CAT-002. CAT-001/CAT-002 formal statuses and missing validator are not waived. CAT-003 only; no frontend/next task or publication authorization.
- **AUTH transfer:** Copy existing server/src/platform/auth/guards.js and auth-guards.test.js byte-for-byte from the original AUTH working checkout; no changes to cookies, session lifetimes, identity or password policy. SHA-256 observed equal for source/copy. This transfers only fixed-scope guards, not the rest of uncommitted AUTH-005 abuse controls. No merge/cherry-pick or original AUTH source edit.
- **FND owner amendment:** FND-DEC-011 owns start-server/context and the new catalog-storage-config helper/tests plus one runtime regression assertion. Reuse lifecycle-owned DB/config; no second pool or .env loader.
- **Multipart choice:** Implementation selected/pinned busboy 1.6.0 after inspecting npm version/engines/dependency/integrity metadata; streamsearch 1.1.0 is its only added transitive lockfile package. Approved single-parser rationale: parse multipart without writing a bespoke protocol parser, then retain FND sharp validation/normalization. Package/lock changes add only these two packages; no opportunistic upgrades. node_modules symlink was replaced by a separate install in CAT so AUTH dependencies were not mutated. Installation reported six moderate graph advisories; runtime-only npm audit reports zero. No audit fix/upgrade applied.
- **Migration:** cat_004_create_curation_state.sql adds an internal singleton coordination row. All new product/admin curation writes lock it before counting/current-product locks; max-eight applies independently to each active flag. Deletes clear flags and retain products/variants/images for history. No existing migration edited; new migration ran only on new disposable databases, including upgrade/rerun tests.
- **Limits:** No existing application DB or server/.env access, no frontend, commit/push/PR/merge/deploy, feature completion or validator replacement. Host limits, full owner integration and original mandatory docs validation remain open.


## CAT-DEC-007 — User-accepted closeout of CAT-002 and CAT-003

- **Status:** explicitly accepted by user, 2026-11-04.
- **Context:** After the report that CAT-002/CAT-003 were implemented/tested locally and formal closure was blocked by the missing validator, the user requested their formal closeout. This records user acceptance as a task-tracking exception, analogous to prior user acceptance closeouts; it does not invent a validator pass.
- **Scope:** CAT-002 and CAT-003 become done by user acceptance only. CAT-001 remains blocked and its checkpoint 2c6bb4f is preserved. No acceptance of CAT-001, FE tasks CAT-004/005 or INT CAT-006 is inferred. Count is 2/6 CAT tasks, BE 2/3 accepted; all three BE implementations exist with their separately recorded evidence.
- **Exception:** Task-tracking completion may be recorded despite the unrun original docs validator, unresolved formal dependency completion and absence of completion commits. Requirements and acceptance criteria are unchanged; existing Passed checkboxes remain unchecked. Code/tests for CAT-002/CAT-003 remain local and uncommitted; no fabricated completion hash.
- **Evidence:** Latest actual full verification: 161/161 unit, 95/95 isolated integration, lint/build/diff passed, zero failed/skipped; CAT-003 appendix records exact commands and limitations. No new tests were run for this documentation-only closeout.
- **Remaining gates:** Original mandatory docs validation stays BLOCKED / NOT RUN. Original tooling, source publication, frozen owner integration, FE/browser/consumer/security/hosting/recovery acceptance remain open. Feature stays in-progress, not merge-ready/release-verified.
- **Authorization boundary:** Documentation closeout only; no source/test modification, commit/push/PR/merge/deploy, new task or frontend work. Prior blocked/historical evidence remains preserved and is superseded only for these two task statuses.


## CAT-DEC-008 — User-authorized CAT-002/CAT-003 checkpoint commits and push

- **Status:** explicitly authorized by user, 2026-11-04.
- **Scope:** Preserve CAT-002/CAT-003 in separate checkpoint commits on work/CAT-backend, then non-force push origin/work/CAT-backend. This supersedes earlier no-publication authorization only for these two checkpoints.
- **CAT-002:** Created checkpoint 43ebb117945afe60babd86c12a55cd4091ea1514, `chore(CAT-002): checkpoint verified public catalog APIs`. It contains public read implementation and its public-only manifest plus publication record.
- **CAT-003:** Planned subject `chore(CAT-003): checkpoint verified admin catalog management`, containing approved admin/shared changes and canonical implementation/acceptance records. Its resulting hash and observed push result are reported after execution rather than invented or followed by a self-referencing hash-only commit.
- **Status integrity:** CAT-002/CAT-003 remain done by explicit user acceptance (CAT-DEC-007), not by a fabricated validator pass. CAT-001 stays blocked; CAT is 2/6 accepted tasks. Original documentation validator remains BLOCKED / NOT RUN, and all feature/owner/FE/INT/security/hosting/recovery acceptance remains unchanged/open. No PR/merge/deployment or next task authorized.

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

## CAT-DEC-017 — READ-CAT-001 consumer acknowledgement

- **Status:** Approved by delegated owner authority.
- **Decision:** The user authorized acknowledgement on behalf of CAT, CART and ORD for the
  existing snapshot read and checkout locking read documented in CAT contracts §4.
  CART consumes the checkout read within its transaction and ORD uses the CART handoff.
- **Evidence:** The 2026-12-23 CAT-006 cross-feature regression in the delivery verification matrix.

## CAT-DEC-009 — Scope CAT admin middleware to owned resources for SET

- Status: user-approved coordinated amendment, 2026-11-04; SET-DEC-002.
- Move existing CAT admin guard/Origin middleware from its broad /admin router to its products/categories/brands child routers. All CAT resources retain the same session/Origin checks; unrelated /admin/settings falls through to its own independent authenticated SET mount.
- Update only the CAT admin integration fixture's initial migration prefix as necessary: seed migrations strictly before cat_004, then upgrade with all later names. A new SET migration exposed that excluding only cat_004 while applying newer SET first violated FND global ordering. Preserve FND out-of-order rejection; no migration history/SQL modification or live-DB repair.
- No CAT business/data/permission change or acceptance/feature-ready claim; normal full CAT regressions remain required and observed in SET-001 verification.


## CAT-DEC-011 — HOME-001 read projections and atomic versioned flag lists

- Status: user-approved owner/consumer amendment, 2026-11-06; HOME-DEC-002 records the explicit preflight approval.
- Add READ-CAT-002 createMerchandisingService({database,imageUrl}).read() with bounded category/curated product projections and admin selection IDs/revision. Only CAT repositories query/write CAT tables. No HOME selection table or direct product write.
- Extend CMD-CAT-001 additively with service.replace(kind,{productIds,version}), kind best-sellers/new-arrivals, at most eight unique canonical BIGINT-string IDs. Lock existing curation singleton, compare global numeric revision, validate all nondeleted target IDs, change the complete desired flag set and affected product versions atomically, then increment revision. Other flag untouched. New list endpoint returns resourceId and numeric version.
- cat_005 adds curation_version to CAT singleton (default 1, positive unsigned integer). Existing CAT create/update/setFlags/delete writers hold the same lock and advance it whenever selection membership changes. Nonflag edits retain revision; accepted whole-list PUT advances it even for an unchanged set. Existing product-version/string contracts and single-product setFlags interface remain unchanged.
- Global revision conservatively conflicts even when the other list changed. Product flag changes advance those product versions; stale product editors cannot overwrite a HOME choice. Deleted products cannot be selected; unavailable-but-existing selected products stay canonical selections but are omitted from purchasable public projections.
- No prior migration edited, no dependency, no full CAT/FE/INT acceptance or publication/merge authority. cat_005 and all tests run only on newly created disposable databases. FND ordering/interruption recovery rules remain unchanged.
