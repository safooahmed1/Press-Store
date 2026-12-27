# Integration Plan

## 1. Integration Principles

Merge owner contracts before consumers, never redefine an interface, preserve task commits/evidence, run post-merge checks, and stop for explicit merge authorization. For AUTH and later features, BE and FE start from the same frozen integration commit. Either lane may become `ready-for-integration` first; feature completion is impossible until the real API INT gate passes. Feature completion is `merge-ready`, not merged or released.

## 2. Ordered Merge Plan

| Order | Source | Target | Preconditions | Post-Merge Verification |
|---:|---|---|---|---|
| 1 | FND feature | `main` | FND-001–006 done; platform suite/build/doc validator | startup, migration, error, storage, build smoke |
| 2 | UI feature | `main` | UI-001–004 done; FND present | visual/a11y/responsive/build |
| 3 | AUTH BE and FE | AUTH integration | frozen contract; each lane's focused gate passes | contract compatibility, auth component/build |
| 4 | AUTH integration | `main` | AUTH-001–005 done; real security/isolation gate | live auth/security/build |
| 5 | CAT BE/FE, SET BE/FE | their integration branches | feature contract frozen; lane gates pass | focused server/client checks |
| 6 | CAT and SET integrations | `main` in dependency order | each INT task done; live consumer/privacy gates | catalog/settings cross-contract checks |
| 7 | HOME BE/FE, CART BE/FE | their integration branches | CAT/AUTH/UI contracts present; lane gates pass | focused server/client checks |
| 8 | HOME and CART integrations | `main` in dependency order | each INT task done against live APIs | HOME/CART cross-feature gates |
| 9 | ORD BE and FE | ORD integration | frozen ORD contracts; ORD-009/010/011 included; lane gates pass | backend transaction/job and client capability suites |
| 10 | ORD integration | `main` | ORD-001–ORD-011 done as applicable; A-001; real E2E | full checkout/payment/order regression |
| 11 | CUS BE and FE | CUS integration | AUTH/ORD reads frozen; lane gates pass | projection and client checks |
| 12 | CUS integration | `main` | CUS-001–003 done; real privacy/query gate | directory/privacy/query checks |
| 13 | ADM BE and FE | ADM integration | owner projections frozen; lane gates pass | projection/navigation/dashboard checks |
| 14 | ADM integration | `main` | ADM-001–ADM-005 done; live admin gate | admin E2E and production build |

## 3. Interface Registry

| Contract ID | Owner | Consumers | Definition Location | Compatibility Rule |
|---|---|---|---|---|
| HTTP-FND-001, DB-FND-001, STO-FND-001, JOB-FND-001, CFG-FND-001, APP-FND-001 | FND | all named features | FND `03-technical-contracts.md` | owner-first; breaking change requires all consumers/full suite |
| UI-UI-001–UI-UI-004 | UI | all client features | UI contracts | breaking props/tokens require visual/a11y consumer updates |
| UI-UI-005 | UI | all client features | UI contracts §6 | token names/values and breakpoint changes require visual regression review |
| API-AUTH-001/002, AUTH-AUTH-001/002, READ-AUTH-001 | AUTH | customer/admin features | AUTH contracts | auth/security changes require critical user approval |
| API-AUTH-003 | AUTH | AUTH account page | [AUTH technical contracts](../02-FEATURES/identity-accounts/03-technical-contracts.md) | Additive account API. AUTH-012 verifies the live flows through the ADM-001 link. |
| API-CAT-001/002, READ-CAT-001/002/003, CMD-CAT-001, UI-CAT-001 | CAT | HOME, CART, ORD, ADM | CAT contracts | money/availability/curation/intent changes require consumer integration |
| API-SET-001/002, READ-SET-001/002 | SET | UI, ORD | SET contracts | projection privacy must never broaden silently |
| API-HOME-001/002 | HOME | HOME UIs | HOME contracts | limits/order changes require scope approval |
| API-CART-001, READ-CART-001, CMD-CART-001 | CART | Cart UI, ORD | CART contracts §§3–4 | Frozen on the local CART integration baseline under CART-DEC-009. |
| API-ORD-001/002/003, READ-ORD-001/002, JOB-ORD-001 | ORD | customer/admin UIs, CUS, ADM | ORD contracts | money/state/expiry changes are critical |
| API-CUS-001, READ-CUS-001 | CUS | CUS UI, ADM | CUS contracts | remains read-only/bounded |
| API-ADM-001, NAV-ADM-001 | ADM | admin dashboard/shell | ADM contracts | new metric/destination needs owner requirement |

## 4. Cross-Feature Scenarios

1. Customer registers → browses/filter catalog → selects available variant → persistent cart survives logout/login.
2. Admin removes a variant → Cart marks it unavailable → Checkout refuses it without partial order.
3. Admin changes discount → Cart/quote show current price → Customer reviews changed quote → order snapshots correct money.
4. SET independent numbers → Wallet/InstaPay selection shows only matching number → Wallet requires sender number.
5. Order create loses response → same idempotency key returns one order and cart remains cleared once.
6. Electronic order pending → admin verifies → prepare/deliver → paid order never expires.
7. Unpaid cash exceeds confirmed cutoff → job cancels → customer list hides it → admin retains it.
8. Admin dashboard counts/recent/attention match CAT/ORD/CUS; navigation reaches every protected feature.

## 5. Contract Change Process

Owner records the decision and version/compatibility impact, updates canonical contract and requirement/task mappings, names every consumer, and obtains both BE and FE owner acknowledgement. Pause affected lane work, update owner and consumers in sequenced non-parallel work, update FE fixtures, run focused and cross-feature checks against both fixtures and the live API, then rerun the docs validator.

## 5.1 API-Delayed Frontend Procedure

1. Confirm the canonical API contract is frozen even though the implementation is unavailable.
2. Implement the complete FE capability against contract fixtures, including success and all required loading/empty/error/unauthorized/validation states.
3. Keep the production adapter pointed at the real endpoint; fixtures remain test/development-only.
4. After FE verification and its task commit, mark only the FE workstream `ready-for-integration` and stop.
5. On later user authorization, move to the next dependency-ready FE task; do not reopen completed waiting work without a contract decision.
6. When BE is ready, merge both lanes into integration and rerun the same scenarios against the real API. Any mismatch fails INT and prevents `merge-ready`.

## 6. Rollback and Recovery

Before merge, retain the source branch and verify a clean target. After merge failure, prefer a documented revert commit rather than history destruction. Database migrations need forward recovery or tested rollback compatible with the previous app. Upload/database backups precede production. Never reset or discard unrelated user work.

## 7. Release Gate

All features are merged with post-merge evidence; all 145 requirements are verified or explicitly disposed; migrations pass empty/upgrade cases; lint, integration, E2E, production build/start, responsive/accessibility/security smokes, Hostinger runbook, backups, and documentation validator pass; unresolved assumptions are confirmed or accepted; user explicitly authorizes deployment.


## 8. Approved AUTH-002 server composition amendment — 2026-11-02

FND-DEC-009 and AUTH-DEC-005 record user approval for the owner/consumer runtime amendment.
FND technical contracts §13 remain canonical for manifest/context behavior. AUTH consumes the
optional contextual factory seam through its two documented mounts; existing static descriptors
remain compatible. No client API URL, request DTO or success envelope is relocated/redefined.
The customer mutation boundary uses the existing same-origin policy and maps safe errors through
HTTP-FND-001. AUTH-005 retains the complete real security/abuse gate; AUTH-004 policy reconciliation
and live client/API checks remain required before INT. No feature merge or release is authorized.

## 9. AUTH-003 approved consumer implementation — 2026-11-02

AUTH-DEC-007/008 and FND-DEC-010 cover the bounded early start, CLI-only configuration reader,
bootstrap security semantics and Node lint coverage. API-AUTH-002 paths/DTOs remain frozen;
401 absent/expired vs 403 customer-only current-session behavior implements the existing boundary.
No FE source/fixture or shared runtime/DB contract changes. AUTH-005 still owns rate limiting,
reusable feature guards and full browser/security acceptance. See §26 evidence and cleanup blockers;
AUTH-003 is not done, and neither lane/feature integration nor publication is authorized.

## 2026-12-21 — AUTH-005 readiness after the AUTH-004 correction

- AUTH-001–004 are present on `feature/AUTH-integration`. The frontend policy correction has been reconciled technically against AUTH-DEC-003. The user authorized the correction and lane merge. A separately identified owner acknowledgement for the INT handoff has not been recorded.
- The integration branch and `main` at `6e5cbbf` have different AUTH and FND runtime source. Main carries abuse controls, shared authentication guards and session cleanup. The bounded approved security policy and evidence are recorded on `origin/Back-end`, including AUTH-DEC-012. Main omits some AUTH tests from these histories. Agree the exact baseline and scope for transferring the existing security controls and test evidence into the AUTH integration branch before starting the gate. This review does not authorize a merge into main or any AUTH-005 changes.
- The existing AUTH tests are prerequisite evidence. Complete the agreed live browser/HTTP, isolation and full security suite during AUTH-005 on the reconciled baseline. Record applicable upstream environment evidence separately from local disposable database results.

## 2026-12-21 — AUTH-005 security baseline selection and preservation review

### Selected references

| Role | Immutable commit | Purpose |
|---|---|---|
| Security runtime | `main` at `6e5cbbf0b4b18d3096a8de35d442a69fc0df2165` | Authoritative source for the runtime already in main, including authentication admission, shared guards, and expired-session cleanup. |
| AUTH integration and lane evidence | `3fdc247551bf8a09c0eb71f69556fb418cf1699c` | Keep AUTH-001–004, the frontend policy correction, existing tests, and approved interface and delivery records. |
| Published security policy, tests, and historical evidence | `origin/Back-end` at `80ab5f6eb6191b910b77a5082971297327c36b25` | Preserve the approved AUTH-DEC-012 policy, public security attestation, source parity, test sources and reporting derivatives. |

The user's delegation closes the AUTH-004 owner acknowledgement documented under AUTH-DEC-003. This supersedes the pending handoff in the preceding review.

### Runtime scope to reconcile in AUTH-005

Git blob comparison found all 21 AUTH runtime JavaScript and SQL files on the selected main commit byte-identical to the published security reference. Eleven runtime files differ from the AUTH integration reference. They cover the admission controls and route wiring, manifest composition, identity and password services, shared guards, session repository, and cleanup job/manifest. The shared production composition files and database transaction outcome files inspected, together with the bootstrap CLI/configuration and package manifests, also match the published reference.

Use the main runtime as the reference during the separately authorized AUTH-005 composition. Preserve existing customer/admin endpoint contracts, both session scopes, AUTH-004 and its policy, and the current migration history. Verify the FND runtime and job registry seams where required before composing the main AUTH code with the integration branch. Changes to those shared owner paths require the documented owner and consumer approval when a shared contract changes. Keep cleanup scheduling inactive unless separately approved. Review cross-feature consumers against the fixed guard contracts without importing unrelated feature implementation.

### Tests and evidence to preserve

Keep all 12 AUTH tests at `3fdc247`, comprising eight server tests and four frontend tests. Those eight server files also exist with identical Git blobs in the published security reference. None of the 19 distinct AUTH test files across the two references is present in the corresponding AUTH paths on the selected main runtime. Seven additional files to preserve from `80ab5f6` follow.

| Coverage | Published test paths |
|---|---|
| Admission controls and HTTP/MySQL behavior | `server/src/platform/auth/auth-abuse.test.js`, `tests/integration/auth/auth-admission.integration.test.js`, `tests/integration/auth/auth-admission-mysql.integration.test.js` |
| Shared authentication guards | `server/src/platform/auth/auth-guards.test.js` |
| Expired-session cleanup and job behavior | `server/src/platform/auth/session-cleanup.test.js`, `server/src/features/auth/jobs/cleanup-expired-sessions.test.js`, `tests/integration/auth/session-cleanup.integration.test.js` |

Preserve test assertions and their required helpers. Review the differing FND manifest and runtime regression tests by ownership before composing the baseline. Do not replace the AUTH integration fixture or live HTTP suites with the runtime-only main tree.

At `80ab5f6`, the policy and provenance are in `AI-DOCS/02-FEATURES/identity-accounts/06-decisions.md`, `AI-DOCS/03-DELIVERY/security-publication/attestation.md`, `source-parity.json` in the same publication directory, and the public SEC-03 verification report. Refer to the published reports and digests without copying private evidence or reclassifying historical results as new runs. The historical missing-validator exception is specific to its published candidate. Run the original validator on the future combined baseline. Keep environment-specific acceptance, including trusted proxy deployment and scheduling, separate from local fixture checks.

This review pins the reference and inventory. It does not compose the runtime, start AUTH-005, certify the live security gate, or merge into main. The separately authorized AUTH-005 task must compose the agreed scope, run the preserved unit and disposable-database tests plus the live browser, isolation and security checks, and record fresh evidence.


## 2026-11-04 — CAT-002 public surface handoff boundary

CAT-DEC-004 authorizes backend-only early development against CAT-001 checkpoint 2c6bb4f. API-CAT-001 public reads are implemented; exact shape/filters/disposition are canonical CAT contracts §15, CAT-DEC-005 and A-011. No full contract freeze, FE acknowledgement, fixture update, consumer integration or merge is claimed. Price interpretation and deployment transaction isolation/query performance remain visible for owner/integration verification. No CAT-003 or frontend work authorized.


## 2026-11-04 — CAT-003 bounded owner handoff

CAT-DEC-006/FND-DEC-011 approve only backend admin development and bounded AUTH guard/FND storage-context seams. Canonical API/transport and CMD-CAT-001 details are CAT contracts §16. All three CAT backend implementations are local/published as explicitly recorded, but formal completion gates remain blocked on original docs validator. FE owner acknowledgement/fixtures, browser/proxy/upload serving, full CAT-006 consumer/security/history/recovery/hosting validation and normal integration baseline/merges remain open. No merge or source publication inferred.

## 2026-11-04 — Acceptance does not satisfy CAT integration gates

CAT-DEC-007 closes CAT-002/CAT-003 task tracking by user acceptance. CAT-001 remains blocked, and frozen owner integration/source publication, FE/browser/consumer/security/hosting/recovery/validator gates remain open. No ready-for-integration or merge-ready claim; no merge authorization.

## 2026-12-23 — SET-001 and SET-002 readiness review after CAT merge

- `origin/work/SET-backend` at `0ac8db769620a35200c9b084b080e723f0bb2b61` records SET-001 accepted for task tracking under SET-DEC-004 and the published checkpoint under SET-DEC-005. The accepted exception did not claim the original docs validator or feature gate passed.
- All six production paths in `server/src/features/settings/`, including the SET migration, are byte-identical between the merged main runtime and the published SET backend. The published branch also contains its README and two tests, which are absent from main. Its checkpoint is not an ancestor of main.
- Main's SET owner backlog still says SET-001 is not started, and its owner documents do not contain SET-DEC-002–005 or the approved A-004 social policy. The published SET owner contract records the concrete initial version-0 provisioning, phone and optional social host rules. SET-002's frontend contract and fixtures require owner-first reconciliation onto the chosen SET integration baseline before implementation. No frontend owner acknowledgement or SET integration branch is inferred.
- A temporary export of the merged source with published SET tests was checked on disposable MySQL. The older `0ac8db7` integration fixture stopped with `MIGRATION_OUT_OF_ORDER` and cancelled eight cases because it applied later migrations before SET. No existing database was touched. The newer migration-aware SET integration test from `80ab5f6`, paired with the published unit file, passed all 15 cases without skips or cancellations. This rerun did not alter either branch.
- SET-002 remains `not-started`. Review and reconcile the accepted backend checkpoint, latest migration-aware tests and documented owner policy, then freeze and acknowledge API-SET-001 for the FE lane. Live SET consumer/privacy acceptance remains SET-003.

## 2026-12-23 — SET frontend handoff preparation

The user authorized reconciliation and approved API-SET-001 for SET-002 under SET-DEC-006.
The local `feature/SET-integration` baseline is main `1e1f9d3`. The six SET production
paths match accepted checkpoint `0ac8db7`, while the two restored tests retain both its
unit checks and the newer `80ab5f6` migration-order assertions. The owner contract,
A-004 and A-013 are reconciled. SET-002 remains not started, with fixtures test-only and
live consumer/privacy verification assigned to SET-003.

## 2026-12-25 — SET-003 storefront consumer finding

The SET lane merge is `b1dee8f`. The public response includes the configured store name,
store phone, WhatsApp phone, and social map. Chrome confirmed that the storefront footer
renders the fallback instead. Existing catalog routes use CustomerShell without a contact
prop, and the UI-owned shell passes that prop through to CustomerFooter without fetching
API-SET-002. The bounded composition requires connecting that projection at the shared
customer shell, with coverage of configured optional links and unavailable contact data.
The frozen API and public DTO already support the required behavior.

## 2026-11-06 — HOME-001 CAT owner/consumer handoff

HOME-DEC-002/CAT-DEC-011 define ordered public content, nullable banner1/banner2, internal CTA whitelist, bounded CAT reads and atomic global-revision selection replacement. Canonical contracts HOME §14 / CAT §17; A-014 details bounds. No frontend source, full frozen owner/fixture acknowledgement, real UI/browser/carousel/consumer integration or full HOME-004 acceptance claimed. SET source is not in this HOME branch; final verification covers all source present on the approved CAT-derived HOME baseline. Global FND migration ordering remains unchanged; deployment across later feature prefixes/partially applied DDL needs its existing separately approved operational process, not history edits or automatic retries.

## 2026-12-26 — HOME backend integration and frontend handoff

HOME-DEC-004 records the freeze of API-HOME-001/002 in the owner contract. HOME-001, CAT-002 and UI-003 are done and their implementations are available in the integration baseline. CAT-DEC-011 and CAT §17 document the CAT projection and atomic revision command. Use the frozen integration HEAD for `work/HOME-frontend` on authorization. HOME-004 owns live frontend composition and complete feature acceptance.

## 2026-12-26 — HOME frontend integration and feature acceptance

Frontend tip `438da6d` is integrated locally at `3d78112`. HOME-004 verified both acceptance criteria with the real HOME/CAT/AUTH/SET composition. HOME is 4/4 and merge-ready. Main merge requires explicit authorization.
