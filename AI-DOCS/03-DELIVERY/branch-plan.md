# Branch Plan

## 1. Repository Policy

| Setting | Value | Source |
|---|---|---|
| Repository URL | `git@github.com:safooahmed1/Press-Store.git` | Existing `origin` configuration |
| Default branch | `main` | Existing repository and workflow default |
| Repository topology | one monorepo; React client and Express server remain together | DEC-004 and DEC-008 |
| Remote sync | `manual` | PRD silent; safe default |
| Pull request required | `yes` for any remote integration | Delivery default; action still requires explicit user instruction |
| Merge strategy | `merge` pending confirmation A-006 | Preserve task/workstream history by default |
| Deployment on merge | `no` | No explicit PRD authorization |

## 2. Branch Registry

FND and UI are grandfathered existing feature branches. For AUTH and later features, create the integration branch only after feature dependencies are present, freeze the contract there, then create BE and FE branches from the exact same integration commit.

| Branch | Type | Parent/Created From | Owner Workstream | Task IDs | Merge Target | Merge Prerequisites | Status |
|---|---|---|---|---|---|---|---|
| `feature/FND-application-foundation` | feature | `main` | WS-FND-01 | FND-001–FND-006 | `main` | FND full suite/build/docs validator; explicit merge instruction | User accepts 6/6 tasks for downstream development (FND-DEC-007/008); original validator BLOCKED / NOT RUN; not release-verified; no commit/push authorization. |
| `feature/UI-design-system-app-shell` | feature | `aa61d3f` FND checkpoint under UI-DEC-002 | WS-UI-01 | UI-001–UI-004 | `main` | UI visual/a11y/responsive suite; FND present in main; explicit merge instruction | active; UI-003 responsive remediation verified; UI-004 correction awaits separate authorization; no push/merge authorized |
| `feature/AUTH-identity-accounts` | feature | `main` after FND | WS-AUTH-01 | AUTH-001–AUTH-005 | `main` | AUTH security suite; explicit merge instruction | planned |
| `feature/CAT-catalog-discovery` | feature | `main` after FND/AUTH/UI | WS-CAT-01 | CAT-001–CAT-006 | `main` | catalog suite/contracts; explicit merge instruction | planned |
| `feature/SET-store-settings` | feature | `main` after FND/AUTH/UI | WS-SET-01 | SET-001–SET-003 | `main` | settings/privacy suite; explicit merge instruction | planned |
| `feature/HOME-homepage-merchandising` | feature | `main` after CAT/UI/AUTH | WS-HOME-01 | HOME-001–HOME-004 | `main` | homepage/CAT/UI suite; explicit merge instruction | planned |
| `feature/CART-persistent-cart` | feature | `main` after CAT/AUTH/UI | WS-CART-01 | CART-001–CART-004 | `main` | cart persistence/integrity suite; explicit merge instruction | planned |
| `feature/ORD-checkout-payments-orders` | feature integration | `main` after CART/SET | ORD parent | None; receives WS-ORD branches | `main` | all three workstreams merge-ready; full ORD E2E; explicit merge instruction | planned |
| `work/WS-ORD-01-order-core` | workstream | `feature/ORD-checkout-payments-orders` | WS-ORD-01 | ORD-001–ORD-003 | `feature/ORD-checkout-payments-orders` | core transaction/idempotency suite; explicit merge instruction | planned |
| `work/WS-ORD-02-customer-orders` | workstream | ORD integration after WS-ORD-01 | WS-ORD-02 | ORD-004–ORD-005 | `feature/ORD-checkout-payments-orders` | customer checkout/history suite; explicit merge instruction | planned |
| `work/WS-ORD-03-admin-operations` | workstream | ORD integration after WS-ORD-01 | WS-ORD-03 | ORD-006–ORD-008 | `feature/ORD-checkout-payments-orders` | admin/expiry suite; A-001 resolved; explicit merge instruction | planned |
| `feature/CUS-customer-directory` | feature | `main` after ORD/AUTH | WS-CUS-01 | CUS-001–CUS-003 | `main` | directory/privacy/query suite; explicit merge instruction | planned |
| `feature/ADM-admin-dashboard` | feature | `main` after CAT/ORD/CUS/UI/AUTH | WS-ADM-01 | ADM-001–ADM-003 | `main` | admin E2E/build/docs validator; explicit merge instruction | planned |
| `feature/AUTH-integration` | integration | `715df78` updated `main` after FND/UI prerequisites | WS-AUTH-INT | AUTH-005 | `main` | BE+FE ready; live security/integration pass | Locally merged into main on 2026-12-23 after user authorization and verification |
| `work/AUTH-backend` | backend | frozen AUTH integration commit | WS-AUTH-BE | AUTH-001–AUTH-003 | `feature/AUTH-integration` | backend suite and contract match; explicit merge | Created from frozen `4e92f8f`. AUTH-001–003 closeouts passed and BE is ready for integration. Existing checkpoints `9b86081`, `7f3849f`, and `7e3ca00` preserved. Locally integrated into `feature/AUTH-integration`; AUTH-005 remains open. |
| `work/AUTH-frontend` | frontend | `4e92f8f` frozen AUTH integration commit | WS-AUTH-FE | AUTH-004 | `feature/AUTH-integration` | component/a11y/build and fixture evidence; explicit merge | AUTH-004 and the password-policy reconciliation from `3c7acc8` are integrated locally; live AUTH-005 gate remains open |
| `feature/CAT-integration` | integration | local main `d0f456c` and verified CAT lanes | WS-CAT-INT | CAT-006 | `main` | BE+FE ready; live CAT gate | locally merged into main on 2026-12-23 after verification |
| `work/CAT-backend` | backend | separate earlier backend baseline under `origin/Back-end` CAT-DEC-002 | WS-CAT-BE | CAT-001–CAT-003 | `feature/CAT-integration` | backend catalog suite; explicit merge | existing remote branch; not derived from the new integration branch; history reconciliation pending |

| `work/CAT-frontend` | frontend | same frozen CAT integration commit | WS-CAT-FE | CAT-004–CAT-005 | `feature/CAT-integration` | client/a11y/responsive/build; explicit merge | planned |

| `feature/SET-integration` | integration | `main` at `1e1f9d3` | WS-SET-INT | SET-003 | `main` | BE+FE ready; live privacy/consumer gate | locally merged into main on 2026-12-25 after verification |
| `work/SET-backend` | backend | published checkpoint `0ac8db7` | WS-SET-BE | SET-001 | `feature/SET-integration` | backend suite and contract match | accepted; implementation matches main; owner evidence reconciled |
| `work/SET-frontend` | frontend | same frozen SET integration commit | WS-SET-FE | SET-002 | `feature/SET-integration` | form/a11y/build; explicit merge | SET-002 locally integrated at `b1dee8f`; post-merge frontend verification passed |
| `feature/HOME-integration` | integration | updated `main` after CAT/AUTH/UI | WS-HOME-INT | HOME-004 | `main` | BE+FE ready; live HOME gate | HOME-001–004 verified; local frontend merge `3d78112`; merge-ready. |
| `work/HOME-backend` | backend | published early baseline `a6603ca` (HOME-DEC-002) | WS-HOME-BE | HOME-001 | `feature/HOME-integration` | backend HOME suite; explicit merge | HOME-001 done at `6dfe599`; locally integrated. |
| `work/HOME-frontend` | frontend | same frozen HOME integration commit | WS-HOME-FE | HOME-002–HOME-003 | `feature/HOME-integration` | client/a11y/responsive/build; explicit merge | Frozen base `55874d6`; locally integrated at `3d78112`. |
| `feature/CART-integration` | integration | `855cbe2` after CAT/AUTH/UI | WS-CART-INT | CART-004 | `main` | BE+FE ready; live CART gate | Local lanes integrated at `2d9ab52`. Merged into local `main` at `3e85587` and verified after merge. |
| `work/CART-backend` | backend | frozen CART integration commit | WS-CART-BE | CART-001–CART-002 | `feature/CART-integration` | backend cart suite; explicit merge | Locally integrated at `2d9ab52`. |
| `work/CART-frontend` | frontend | same frozen CART integration commit | WS-CART-FE | CART-003 | `feature/CART-integration` | client/responsive/build; explicit merge | Locally integrated at `2d9ab52`. |
| `feature/ORD-integration` | integration | updated `main` after CART/SET | WS-ORD-INT | ORD-005, ORD-008 | `main` | BE+FE ready; live order E2E; A-001 | planned |
| `work/ORD-backend` | backend | frozen ORD integration commit | WS-ORD-BE | ORD-001–ORD-003, ORD-006, ORD-009, ORD-011 | `feature/ORD-integration` | backend order/payment/job suite; explicit merge | planned |
| `work/ORD-frontend` | frontend | same frozen ORD integration commit | WS-ORD-FE | ORD-004, ORD-007, ORD-010 | `feature/ORD-integration` | checkout/customer/admin UI suite; explicit merge | planned |
| `feature/CUS-integration` | integration | updated `main` after ORD/AUTH/UI | WS-CUS-INT | CUS-003 | `main` | BE+FE ready; live privacy/query gate | planned |
| `work/CUS-backend` | backend | frozen CUS integration commit | WS-CUS-BE | CUS-001 | `feature/CUS-integration` | backend projection suite; explicit merge | planned |
| `work/CUS-frontend` | frontend | same frozen CUS integration commit | WS-CUS-FE | CUS-002 | `feature/CUS-integration` | client/responsive/build; explicit merge | planned |
| `feature/ADM-integration` | integration | updated `main` after CAT/ORD/CUS/AUTH/UI | WS-ADM-INT | ADM-002–ADM-003 | `main` | BE+FE ready; full admin E2E | planned |
| `work/ADM-backend` | backend | frozen ADM integration commit | WS-ADM-BE | ADM-004 | `feature/ADM-integration` | dashboard projection suite; explicit merge | planned |
| `work/ADM-frontend` | frontend | same frozen ADM integration commit | WS-ADM-FE | ADM-001, ADM-005 | `feature/ADM-integration` | navigation/dashboard client suite; explicit merge | planned |

## 3. Task-to-Branch Map

| Task IDs | Lane / Workstream | Branch | Planned Commit Pattern |
|---|---|---|---|
| FND-001–FND-006 | legacy / WS-FND-01 | `feature/FND-application-foundation` | existing planned subjects remain authoritative |
| UI-001–UI-004 | legacy FE / WS-UI-01 | `feature/UI-design-system-app-shell` | existing planned subjects remain authoritative |
| AUTH-001–AUTH-003 | BE / WS-AUTH-BE | `work/AUTH-backend` | existing per-task subjects |
| AUTH-004 | FE / WS-AUTH-FE | `work/AUTH-frontend` | `feat(AUTH-004): build authentication screens` |
| AUTH-005 | INT / WS-AUTH-INT | `feature/AUTH-integration` | `test(AUTH-005): enforce authentication security` |
| CAT-001–CAT-003 | BE / WS-CAT-BE | `work/CAT-backend` | existing per-task subjects |
| CAT-004–CAT-005 | FE / WS-CAT-FE | `work/CAT-frontend` | existing per-task subjects |
| CAT-006 | INT / WS-CAT-INT | `feature/CAT-integration` | `test(CAT-006): verify catalog integrity contracts` |
| SET-001 | BE / WS-SET-BE | `work/SET-backend` | `feat(SET-001): add store settings contracts` |
| SET-002 | FE / WS-SET-FE | `work/SET-frontend` | `feat(SET-002): build admin settings UI` |
| SET-003 | INT / WS-SET-INT | `feature/SET-integration` | `test(SET-003): verify settings projections` |
| HOME-001 | BE / WS-HOME-BE | `work/HOME-backend` | `feat(HOME-001): add homepage content API` |
| HOME-002–HOME-003 | FE / WS-HOME-FE | `work/HOME-frontend` | existing per-task subjects |
| HOME-004 | INT / WS-HOME-INT | `feature/HOME-integration` | `test(HOME-004): verify homepage limits and ordering` |
| CART-001–CART-002 | BE / WS-CART-BE | `work/CART-backend` | existing per-task subjects |
| CART-003 | FE / WS-CART-FE | `work/CART-frontend` | `feat(CART-003): build cart experience` |
| CART-004 | INT / WS-CART-INT | `feature/CART-integration` | `test(CART-004): verify cart persistence and isolation` |
| ORD-001–ORD-003, ORD-006, ORD-009, ORD-011 | BE / WS-ORD-BE | `work/ORD-backend` | existing subjects; new: `feat(ORD-009): add customer order reads`, `feat(ORD-011): add unpaid cash expiry job` |
| ORD-004, ORD-007, ORD-010 | FE / WS-ORD-FE | `work/ORD-frontend` | existing subjects; new: `feat(ORD-010): build customer order history` |
| ORD-005, ORD-008 | INT / WS-ORD-INT | `feature/ORD-integration` | `test(ORD-005): integrate customer order history`; `test(ORD-008): verify expiry and order E2E` |
| CUS-001 | BE / WS-CUS-BE | `work/CUS-backend` | `feat(CUS-001): add customer directory API` |
| CUS-002 | FE / WS-CUS-FE | `work/CUS-frontend` | `feat(CUS-002): build customer directory UI` |
| CUS-003 | INT / WS-CUS-INT | `feature/CUS-integration` | `test(CUS-003): verify directory scope and privacy` |
| ADM-004 | BE / WS-ADM-BE | `work/ADM-backend` | `feat(ADM-004): add dashboard projections` |
| ADM-001, ADM-005 | FE / WS-ADM-FE | `work/ADM-frontend` | `feat(ADM-001): compose admin navigation`; `feat(ADM-005): build lightweight dashboard` |
| ADM-002–ADM-003 | INT / WS-ADM-INT | `feature/ADM-integration` | `test(ADM-002): integrate dashboard projections`; `test(ADM-003): verify admin integration` |

## 4. Merge Order

1. Complete and explicitly merge the grandfathered FND and UI branches in their documented dependency order.
2. For each later feature: create integration → freeze contracts → create BE and FE from the same commit → complete lane tasks independently → explicitly merge each ready lane into integration → run INT task → declare feature `merge-ready` → wait for explicit merge to `main`.
3. Cross-feature order remains AUTH; CAT and SET; HOME and CART; ORD; CUS; ADM. The two features in each named pair may progress in parallel when their path/dependency checks pass.
4. A finished FE branch may wait as `ready-for-integration` while its developer moves, after authorization, to the next ready FE capability. It does not bypass the INT gate.

### Exact Task Coverage

The registry and task map cover these exact IDs (ranges elsewhere are descriptive): FND-001, FND-002, FND-003, FND-004, FND-005, FND-006; UI-001, UI-002, UI-003, UI-004; AUTH-001, AUTH-002, AUTH-003, AUTH-004, AUTH-005; CAT-001, CAT-002, CAT-003, CAT-004, CAT-005, CAT-006; SET-001, SET-002, SET-003; HOME-001, HOME-002, HOME-003, HOME-004; CART-001, CART-002, CART-003, CART-004; ORD-001, ORD-002, ORD-003, ORD-004, ORD-005, ORD-006, ORD-007, ORD-008, ORD-009, ORD-010, ORD-011; CUS-001, CUS-002, CUS-003; ADM-001, ADM-002, ADM-003, ADM-004, ADM-005.

## 5. Remote Actions Policy

Do not push, open a pull request, merge remotely, create repositories, deploy, or release without explicit user authorization for that action. Existing `origin` is configuration, not authorization. When authorized, a pull request is required; deployment does not happen automatically on merge.

## 6. Conflict Rules

Stop when a conflict touches another owner's canonical path or contract. BE never resolves FE source conflicts and FE never resolves BE source conflicts. Contract conflicts return to the integration owner and require both consumers to be reconciled. Never discard user or unrelated work.

## 7. Historical Branch Exceptions

The 2026-10-21 FND checkpoint authorization and all later FND/UI evidence remain historical and unchanged on their owning branches. DEC-008 introduces no retroactive branch rename, merge, push, completion, or release authorization.

## 2026-11-02 — AUTH-003 current development disposition

AUTH-DEC-007/008 approve only the AUTH-003 early start and admin bootstrap/API policy;
FND-DEC-010 approves exact shared config/ESLint paths. Implementation and isolated verification
are recorded in verification-matrix §26. AUTH-003 is blocked on original documentation validation
and failed sandbox fixture cleanup. AUTH-001/002 remain blocked; AUTH is 0/5 and not ready for
integration. Current branch work/AUTH-backend remains at checkpoint 7f3849f with uncommitted
AUTH-003 changes. No commit, push, merge, deploy, FE change or next task is authorized. This current
entry supersedes earlier current-state references saying AUTH-003 is not started; history is retained.

### 2026-11-02 — Latest verification supersedes cleanup blocker

Verification-matrix §27 records requested full rerun (unit 140/140, integration 71/71, lint/build/
diff pass) and observed host cleanup. Earlier §26 cleanup blocker is resolved; original mandatory
documentation validation remains BLOCKED / NOT RUN. AUTH-003 still blocked, no commit or next task.


## 2026-11-04 — CAT-001 bounded baseline exception

CAT-DEC-002 overrides only CAT-001's development branch creation prerequisite: work/CAT-backend starts from 7e3ca00152afc3181a1ae2eaf3beff9f7888b6f1 in /home/tarek/projects/Press-Store-CAT-backend. The normally required feature/CAT-integration frozen baseline is not claimed or created. BE/FE common-baseline freeze, explicit merges and full integration remain required later. Original AUTH checkout changes/stashes are preserved; no AUTH changes are carried into this branch. No push/deploy authorization.

## 2026-11-04 — Accepted CAT-002/CAT-003 task closeout

CAT-DEC-007 supersedes earlier blocked task-tracking status for CAT-002/003 only. They are accepted done, BE 2/3 and feature 2/6. CAT-001 remains blocked; implementation commits/source publication and full docs/feature/owner integration gates remain open. No next task or remote operation authorized.


## 2026-11-04 — Current checkpoint publication disposition

CAT-DEC-008 authorizes separate CAT-002/CAT-003 checkpoint commits and non-force push. CAT-002 checkpoint is 43ebb117945afe60babd86c12a55cd4091ea1514. CAT-003 planned subject is chore(CAT-003): checkpoint verified admin catalog management; resulting hash/push confirmation are reported from Git after execution, not invented in this record. Earlier local/uncommitted/no-authorization entries remain historical and are superseded for this publication only. Task accounting remains CAT-002/003 accepted done (2/6, BE 2/3); CAT-001 blocked. Original docs validation BLOCKED / NOT RUN; feature remains in-progress, all three Passed boxes unchecked. No new code tests run for publication, no PR/merge/deploy/next task.


## 2026-11-06 — HOME-001 approved early baseline

HOME-DEC-002 permits work/HOME-backend from published a6603ca5f2b5eb54b75e530906cee42821ec371e in /home/tarek/projects/Press-Store-HOME-backend without the normal frozen HOME integration baseline. Only four approved FND/CAT composition/fixture files are copied from SET; SET settings source/migration and all its uncommitted work remain separate, no merge/cherry-pick. CAT-DEC-011 owns the additional HOME consumer amendment. Existing CAT closeout/SET/AUTH worktrees and stashes preserved. No completion/validator waiver, frontend, commit/push/merge/deploy or next task.


## 2026-11-06 — User-authorized HOME-001 checkpoint publication

The user explicitly requested uploading SET and HOME to GitHub. HOME-DEC-003 authorizes one preservation checkpoint for HOME-001 and non-force push of work/HOME-backend to origin, separately from the other worktree. Planned subject: `chore(HOME-001): checkpoint verified homepage APIs`. HOME-001 remains formally blocked, feature 0/4; this does not accept or close the task. Original required docs validation remains BLOCKED / NOT RUN; all full feature/FE/INT/hosting/recovery/security/merge gates and unchecked acceptance boxes remain unchanged.

Existing observed verification: 168 unit / 105 isolated integration, lint/build/diff passed, no failed/cancelled/skipped tests. No new code checks claimed during this docs/Git-only publication. Include only this task's source/tests/approved shared-owner amendments/docs. Preserve original CAT/AUTH and the other feature's work; no frontend, DB/env access, PR/merge/deployment or next task. The resulting checkpoint hash and observed push result are reported after execution rather than invented in a self-referencing follow-up commit. Earlier local/uncommitted/no-publication statements remain historical, superseded only for this authorized publication.
## Administrator account settings

AUTH-006 uses `work/AUTH-backend`. AUTH-011 uses `work/AUTH-frontend`. AUTH-012 verifies their integration on `feature/AUTH-integration`, where API-AUTH-003 is frozen.
