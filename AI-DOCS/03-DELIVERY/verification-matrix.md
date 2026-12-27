# Verification Matrix

## 25. CAT-005 AUTH route discovery compatibility — 2026-12-21

| Check | Command or procedure | Observed result |
|---|---|---|
| Direct component checks | Node 24.24.0 with `node --test --test-isolation=none src/features/catalog/admin/admin.component.test.js` and the same command for `src/features/catalog/shop/catalog.component.test.js` | CAT-005 21/21 and CAT-004 9/9 passed on `work/CAT-frontend`. |
| AUTH-present candidate | Same admin command, lint and build after adding AUTH-004 files from `8c6741d` in an isolated snapshot | 21/21 admin checks passed, including discovering the login link through the actual manifest. Lint and build passed. |
| Catalog runner and build | `npm run test -- catalog`, `npm run lint`, `npm run build` on the frontend branch | All exit 0. |
| Documentation and diff | Original documentation validator, `git diff --check`, `git diff --cached --check` | Passed. No merge or live CAT integration is claimed. |

## 24. CAT-005 admin access correction and CAT-004 regression — 2026-12-21

| Check | Command or procedure | Observed result |
|---|---|---|
| CAT-005 focused | Node 24.24.0 with `node --test --test-isolation=none src/features/catalog/admin/admin.component.test.js` | 20/20 passed. Covers all nine direct entries, session response validation and manual recovery, 401 and 403, late response suppression, browser history, Strict Mode, and existing CRUD and form behavior. |
| CAT-004 regression | Node 24.24.0 with `node --test --test-isolation=none src/features/catalog/shop/catalog.component.test.js` | 9/9 passed. Covers supported filters, pagination, gallery, variants, quantity, and cart intent with contract fixtures. |
| Catalog runner | `npm run test -- catalog` | Exit 0. Runner reported 24 entries including file wrappers. The direct runs above establish the component test counts. |
| Accessibility | axe in component tests and Chrome keyboard/focus smoke | Automated markup checks passed with contrast excluded in JSDOM. Chrome verified keyboard focus and focus on the permission alert. |
| Browser | Headless Chrome via DevTools Protocol against Vite with a temporary same-origin HTTP fixture, including image responses. | At 390×844, 768×1024, and 1440×900, Shop, Product Details, product and category edit, and brand creation had no horizontal overflow. Verified gallery image loading and selection at all three viewports. Verified direct 403 and 401, public Shop while signed out, and a save returning 401 after the form opened as admin. The denied direct route issued no private catalog read. |
| Browser timeout diagnosis | Inspect the selected DevTools target URL, then rerun against the page target. | The original script selected a Chrome extension background page and waited for an app selector there. After selecting the page, the rerun exposed a React Strict Mode remount issue in admin edit. Access lifecycle handling was corrected and a focused regression was added. The final Chrome run exited 0. |
| Build and repository checks | `npm run lint`, `npm run build`, original documentation validator, `git diff --check`, `git diff --cached --check` | Passed. No typecheck script is available. |
| Limits | Fixture-backed frontend verification. | Live AUTH, MySQL, image storage, and consumer integration remain part of CAT-006. The login link was exercised in the component test with login-route availability enabled. |

## 23. CAT-005 fixture-backed admin frontend — 2026-12-20

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused component/adapter tests | Node v24.15.0: `node --test src/features/catalog/admin/admin.component.test.js` | 13/13 passed: transport/multipart/versioned delete, currency/text/images, empty/auth/error states, category and brand forms, stale conflict/input preservation, pagination, ordered images, variant validation, creation and delete confirmation/focus. Fixtures do not prove backend behavior. |
| Accessibility tooling | axe in focused component tests | No reported violations for admin list and product form fixture markup; color contrast disabled because JSDOM lacks canvas. Not a complete manual accessibility audit. |
| Catalog test command | Node v24.15.0: `npm run test -- catalog` | Exit 0, 44 reported tests/files, including 13 admin and nine storefront fixture checks; name-filtered runner also reports files without matching tests. No live backend integration claimed. |
| Lint and build | Node v24.15.0: `npm run lint`; `npm run build` | Both pass. No typecheck script exists. |
| Browser fixture smoke | Chrome DevTools against temporary in-memory fixture API and Vite; product/category edit at 390×844, 768×1024, 1440×900; brand create/edit/delete at 390×844 | No horizontal overflow observed in measured views. Product edit save and delete-confirmation display, category edit view, and brand create/edit/confirmed delete were exercised against the temporary fixture, not a live API. Screenshots temporarily outside repository. |
| Documentation and diff | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .`; `git diff --check`; `git diff --cached --check` | Pass. |
| Intermediate failures | Initial lint and focused test runs; final reruns above | Initial lint rejected a non-component export; corrected. Two initial tests used exact label queries that included the visible required marker; corrected, and test query/mutation cache timers were bounded so the runner exits. One batch was interrupted by an environment restart; the interrupted checks were rerun successfully. Initial staged whitespace check found an extra EOF blank line; corrected. |
| Limitations | Fixture and design review only | No real API/session, MySQL, storage, uploaded-image rendering, cross-feature integration, full contrast audit, feature acceptance, merge, or release is claimed. CAT-006 and the separate admin navigation owner retain those gates. Existing unrelated `package-lock.json` modification is preserved. |

## 22. CAT-005 admin-contract preparation — 2026-12-20

| Check | Command or procedure | Observed result |
|---|---|---|
| Core source comparison | `git diff --quiet a6603ca HEAD -- server/src/features/catalog/routes/multipart.js server/src/features/catalog/services/admin-catalog.js server/src/features/catalog/services/admin-input.js server/src/features/catalog/services/catalog-input.js` | Exit 0; multipart and admin service/input core match accepted CAT-003 checkpoint. |
| Later admin source delta | `git diff --stat a6603ca HEAD -- server/src/features/catalog/routes/admin-routes.js server/src/features/catalog/repositories/admin-catalog.js` | Two files changed (6+/3- lines and 27-line repository delta): guard placement, curation revision/advance, image-preservation, and an internal product-count helper; source inspection confirmed no frozen request/response shape change. |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | PASS: generated project documentation is structurally valid. |
| Whitespace | `git diff --check` | Exit 0. |
| Lint | `npm run lint` under Node v22.23.2 | Exit 0; not a Node 24 CAT feature gate, no application tests/build claimed. |
| Scope and limitations | `git status --short`; diff review | Only CAT contract/backlog/change-log/decision, assumption register, and CAT delivery documentation changed; pre-existing `package-lock.json` modification preserved unstaged. No server/client implementation, live API/MySQL/storage/browser check, feature acceptance, merge, push, or release claimed. |

## 21. CAT-004 fixture-backed storefront — 2026-12-20

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused component tests | Node v24.15.0: `node --test src/features/catalog/shop/catalog.component.test.js` | 9/9 pass: HTTP adapter, filter requests and validation, pagination, empty/error recovery, gallery, matching variants, quantity, pending/failed/success cart intent, keyboard activation, and fixture markup. Fixture behavior does not prove backend filtering. |
| Automated accessibility | axe in focused tests | No reported violations for Shop and detail fixture markup; color-contrast rule disabled because JSDOM has no canvas. Not a full manual accessibility audit. |
| Catalog test command | Node v24.15.0: `npm run test -- catalog` | Exit 0, 31 reported tests/files including the nine CAT fixture checks; name-filtered runner also reports files without matching tests. Not evidence of live backend integration. |
| Lint and build | Node v24.15.0: `npm run lint` and `npm run build` | Both pass. No typecheck script exists. |
| Browser fixture smoke | Chrome DevTools with temporary same-origin fixture proxy and Vite, Shop and detail at 390×844, 768×1024, 1440×900 | No horizontal overflow observed in measured views. Mobile filter expands, images load, gallery switches, and `/shop?categoryId=2#top` redirects preserving query/hash. Responsive screenshots stored temporarily outside repository. Not a live API or actual storage check. |
| Documentation and diff | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .`; `git diff --check` | Pass. |
| Limitations | Existing Vite development proxy handles `/api` but not `/uploads`; browser smoke supplied images via temporary fixture proxy. | No live MySQL, real API, storage, CART handler, production browser, feature-level acceptance, merge or release is claimed. Live integration belongs to CAT-006. |

## 20. CAT public-contract preparation — 2026-12-20

| Check | Command or procedure | Observed result |
|---|---|---|
| Existing registry tests | `node --test src/app/feature-actions.test.js` | 5/5 pass under Node v22.23.2; this is below the project's supported Node 24 and is not a CAT completion gate. |
| Specific ID behavior | `node --input-type=module -e 'import assert from "node:assert/strict"; import {createFeatureActionRegistry} from "./src/app/feature-actions.js"; const r=createFeatureActionRegistry(); assert.throws(()=>r.register("catalog.add-to-cart",()=>{}),/kebab-case/); r.register("catalog-add-to-cart",x=>x); assert.deepEqual(await r.dispatch("catalog-add-to-cart",{variantId:"7",quantity:2}),{variantId:"7",quantity:2}); console.log("PASS: old ID rejected; new ID dispatches payload")'` | Pass under Node v22.23.2; synthetic handler only, no CART or HTTP integration. |
| Public-source comparison | `git diff --quiet origin/Back-end main -- server/src/features/catalog/routes/public-routes.js server/src/features/catalog/services/public-catalog.js server/src/features/catalog/services/public-input.js server/src/features/catalog/repositories/public-catalog.js` | Exit 0; these four source files match. The backend branch contains tests absent from `main`; no test-history equivalence is inferred. |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Passed in the current environment. Earlier missing-validator evidence remains historical. |
| Whitespace | `git diff --check` | Exit 0. |
| Lint | `npm run lint` | Exit 0 under Node v22.23.2; not a Node 24 CAT feature gate. |
| Remaining | CAT-004 fixture checks; backend history reconciliation; later real API and cross-feature checks | Not run or not yet obtained; no feature, frontend, live API, browser, hosting, or release acceptance claimed. |

## 1. Task Verification

| Task ID | Requirement IDs | Acceptance Criteria | Focused Checks | Broader Checks | Manual Evidence | Required for Done |
|---|---|---|---|---|---|---|
| FND-001 | REQ-FND-001/002/003/010/025 | AC-FND-001 | runtime/manifest tests | lint | dev/prod route smoke | yes |
| FND-002 | REQ-FND-012/020/023/027 | AC-FND-002 | migration/transaction tests | DB integration | query/upgrade notes | yes |
| FND-003 | REQ-FND-005/007/011/014/021/022/024/028; REQ-SCOPE-001 | AC-FND-001/002 | HTTP/error/validation tests | lint/integration | response inspection | yes |
| FND-004 | REQ-FND-018/026 | AC-FND-003 | storage/security tests | integration | file path/compensation inspection | yes |
| FND-005 | REQ-FND-019/020/029 | AC-FND-002 | harness/redaction tests | platform suite | representative logs/query plans | yes |
| FND-006 | REQ-FND-013/024/025/029 | AC-FND-004 | config/build/start, secret-bundle and `npm run test:production` (fake DB) | full FND/build still required | actual Hostinger/DB/session/persistence/backup runbook smoke still required | yes |
| UI-001 | REQ-FND-004/008, REQ-UI-001/002/003 | AC-UI-001 | token/style tests | build | frontend-design visual evidence | yes |
| UI-002 | REQ-FND-015, REQ-UI-001 | AC-UI-002 | component/a11y tests | UI suite | keyboard/contrast | yes |
| UI-003 | REQ-FND-016, REQ-UI-004/005 | AC-UI-002 | shell/navigation tests | UI+SET integration | mobile nav/footer | yes |
| UI-004 | REQ-FND-016, REQ-UI-006/007 | AC-UI-003 | layout/a11y tests | build | viewport/zoom matrix | yes |
| AUTH-001 | REQ-AUTH-001/002/010/012 | AC-AUTH-003 | schema/hash/session tests | migration | cookie/config inspection | yes |
| AUTH-002 | REQ-AUTH-003/004/005/011 | AC-AUTH-001 | customer API tests | auth integration | response/cookie flow | yes |
| AUTH-003 | REQ-AUTH-006/007/013, REQ-SCOPE-002 | AC-AUTH-002 | bootstrap/admin API tests | auth integration | no registration/secret check | yes |
| AUTH-004 | REQ-AUTH-003/004/005 | AC-AUTH-001 | UI/form tests | build | mobile/keyboard forms | yes |
| AUTH-005 | REQ-AUTH-008/009/014 | AC-AUTH-002/003 | isolation/CSRF/rate tests | full auth suite | security inspection | yes |
| CAT-001 | REQ-CAT-001/002/003/006/017/018 | AC-CAT-001 | schema/money/variant tests | migration | data invariant review | yes |
| CAT-002 | REQ-CAT-005/009–013/015/019 | AC-CAT-002 | API/filter matrix | catalog integration | pagination/query plan | yes |
| CAT-003 | REQ-CAT-004/016–019 | AC-CAT-001/003 | admin/upload/conflict tests | auth/storage integration | admin response inspection | yes |
| CAT-004 | REQ-CAT-007–015, REQ-SCOPE-006/008/009/016 | AC-CAT-002 | UI/filter/gallery tests | build | responsive/keyboard/no-scope check | yes |
| CAT-005 | REQ-CAT-004/016–018 | AC-CAT-003 | admin UI/form tests | catalog suite | responsive CRUD flow | yes |
| CAT-006 | REQ-CAT-020, REQ-FND-020, REQ-SCOPE-020 | AC-CAT-001/003 | availability/consumer tests | full CAT/build | contract/query review | yes |
| SET-001 | REQ-SET-001/002/003 | AC-SET-001/002 | schema/API/projection tests | auth integration | response/privacy inspection | yes |
| SET-002 | REQ-SET-001/002 | AC-SET-001 | form/conflict tests | build | mobile/keyboard form | yes |
| SET-003 | REQ-SET-003/004 | AC-SET-002 | consumer/privacy tests | UI/ORD contract checks | log/response inspection | yes |
| HOME-001 | REQ-HOME-002–005/007/009 | AC-HOME-001/002 (backend) | schema/API/limit tests | CAT/storage integration | admin invariant review | yes |
| HOME-002 | REQ-FND-009, REQ-HOME-001/002/005/006/008/009 | AC-HOME-001 | public UI/carousel tests | build | section/viewport/a11y evidence | yes |
| HOME-003 | REQ-HOME-003–007/009/010 | AC-HOME-002 | admin UI/form tests | HOME/CAT integration | responsive admin flow | yes |
| HOME-004 | REQ-HOME-010 | AC-HOME-001/002 | full HOME regression | build | order/limit visual review | yes |
| CART-001 | REQ-CART-001/002/003 | AC-CART-001 | schema/API/isolation tests | AUTH/CAT integration | persistence flow | yes |
| CART-002 | REQ-CART-003/004/005 | AC-CART-002 | price/availability/concurrency tests | CAT contract suite | stale-item review | yes |
| CART-003 | REQ-CART-001/003/004 | AC-CART-001/002 | UI/quantity/state tests | build | responsive/keyboard cart | yes |
| CART-004 | REQ-CART-002/004 | AC-CART-001/002 | full persistence/isolation tests | CART feature suite | logout/return scenario | yes |
| ORD-001 | REQ-PAY-009/010/012, REQ-ORD-002/013/015 | AC-ORD-002 | migration/state/snapshot tests | DB integration | lifecycle review | yes |
| ORD-002 | REQ-PAY-001/003–008/011, REQ-SCOPE-010/013 | AC-ORD-001 | quote/payment matrix | CAT/CART/SET integration | copy/data inspection | yes |
| ORD-003 | REQ-PAY-001/010/011, REQ-ORD-013/014 | AC-ORD-001 | transaction/idempotency/race tests | order integration | duplicate-response recovery | yes |
| ORD-004 | REQ-PAY-001–008 | AC-ORD-001 | checkout UI/a11y tests | E2E/build | payment/copy/viewport flow | yes |
| ORD-005 | REQ-ORD-001/002/003/005, REQ-SCOPE-017 | AC-ORD-003 | API-ORD-002/client contract match | live customer-history integration/build | active/cancelled visibility against real API | yes |
| ORD-006 | REQ-PAY-009/010, REQ-ORD-007/008/009/011/012/015 | AC-ORD-002/004 | admin action/state/link tests | auth/order integration | manual verification flow | yes |
| ORD-007 | REQ-ORD-007–012 | AC-ORD-004 | admin UI/action tests | build | daily mobile/desktop flow | yes |
| ORD-008 | REQ-PAY-012, REQ-ORD-004/005/006 | AC-ORD-005 | live expiry/client projection integration | full ORD E2E/build | rerun/log/visibility review | yes |
| ORD-009 | REQ-ORD-001/002/003/005, REQ-SCOPE-017 | AC-ORD-003 | customer API isolation/pagination tests | order backend suite | response/privacy inspection | yes |
| ORD-010 | REQ-ORD-001/002/003/005, REQ-SCOPE-017 | AC-ORD-003 | customer history component/a11y tests with contract fixtures | client build | responsive/empty/error fixture matrix | yes |
| ORD-011 | REQ-PAY-012, REQ-ORD-004/005/006 | AC-ORD-005 | clock/race/rerun job tests | order backend suite | job log/state inspection | yes |
| CUS-001 | REQ-CUS-001/002 | AC-CUS-001 | API/projection/auth tests | AUTH/ORD integration | query count/plan | yes |
| CUS-002 | REQ-CUS-001/002/003 | AC-CUS-001/002 | UI/pagination tests | build | responsive list/detail | yes |
| CUS-003 | REQ-CUS-003, REQ-SCOPE-007 | AC-CUS-002 | privacy/no-write/scope tests | full CUS suite | source/response inspection | yes |
| ADM-001 | REQ-ADM-001/004 | AC-ADM-001 | route/nav/auth tests | admin integration | drawer/keyboard/viewport | yes |
| ADM-002 | REQ-ADM-002/003, REQ-SCOPE-011/021 | AC-ADM-002 | API-ADM-001/client contract match | live owner-contract integration | no-chart/revenue inspection against real API | yes |
| ADM-003 | REQ-ADM-004 | AC-ADM-001/002 | admin E2E | lint/build/full admin | complete navigation matrix | yes |
| ADM-004 | REQ-ADM-002/003, REQ-SCOPE-011/021 | AC-ADM-002 | projection/auth/scope API tests | owner-contract backend checks | bounded count/list inspection | yes |
| ADM-005 | REQ-ADM-002/003, REQ-SCOPE-011/021 | AC-ADM-002 | dashboard component/a11y tests with fixtures | client build | responsive/loading/error/no-chart matrix | yes |

## 2. Observed UI-001 Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused UI tests | `npm run test -- ui` using Node 24; the existing child-process regression helper required authorized elevated execution because sandbox `spawnSync npm` returned EPERM | 23 passed, 0 failed; includes five UI token/style tests and the foundation selection regressions |
| Foundation regression | `npm run test -- foundation` using Node 24 with the same elevated execution boundary | 93 passed, 0 failed |
| Lint | `npm run lint` | Exit 0 |
| Build | `npm run build` | Exit 0; Vite 8.3.5 emitted 9.00 kB CSS, 34.92 kB Archivo WOFF2, and 165.96 kB Noto Sans Arabic WOFF2 before gzip |
| Visual QA | Chrome headless against a temporary UI specimen importing `/src/styles/index.css` at 390×844, 768×1024, and 1440×900; English-first copy plus long Arabic RTL sample | All three viewports rendered without horizontal overflow; screenshots saved under `AI-DOCS/02-FEATURES/design-system-app-shell/evidence/` |
| Whitespace | `git diff --check` | Pass |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Required final check; run again after all documentation edits before commit |

UI-001 is task-complete at 1/4. AC-UI-001 remains a shared feature criterion until UI-002 primitives render representative consumers. No push, merge, deployment, or UI-002 implementation was performed.

## 7. Observed UI-002 Partial Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused UI tests | `PATH=<Node 24 runtime> npm run test -- ui` with the existing child-process helper under the authorized elevated boundary | 24 passed, 0 failed; includes UI-002 static contract tests and all foundation/UI regressions |
| Lint/build | `PATH=<Node 24 runtime> npm run lint`; `PATH=<Node 24 runtime> npm run build` | Both passed; Vite built 69 modules |
| DOM/component/a11y tooling | Install `@testing-library/react`, `@testing-library/user-event`, `jsdom`, and `axe-core` as dev dependencies using Node 24 | **BLOCKED:** repeated npm registry attempts ended with `ETIMEDOUT` on a transitive package; manifests remained unchanged |
| Completion status | Re-read UI-002 acceptance and completion gate | Remains `in-progress`; no completion commit or done claim |

## 8. Observed UI-002 Completion Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Component interaction/accessibility | `node --test src/shared/ui/ui-002.component.test.js` using Node 24 | 6 passed, 0 failed; Button pending, Field ARIA, Price/Image recovery, Dialog focus return, state recovery, and axe checks |
| Focused UI suite | `PATH=<Node 24 runtime> npm run test -- ui` with the existing child-process helper under the authorized elevated boundary | 30 passed, 0 failed |
| Foundation regression | `PATH=<Node 24 runtime> npm run test -- foundation` | 94 passed, 0 failed |
| Lint/build/audit | Node 24 `npm run lint`; `npm run build`; `npm audit --json` | Passed; zero vulnerabilities; Vite built 69 modules |
| Whitespace/docs | `git diff --check`; required documentation validator | Passed |
| Completion status | UI-002 acceptance/completion gate review | Done; UI feature remains 2/4 and AC-UI-002 remains shared until UI-003 shell behavior is implemented |

## 9. Observed UI-003 Partial Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Customer shell component/a11y | `node --test src/shared/ui/shell/customer/ui-003.component.test.js` using Node 24 | 5 passed, 0 failed; landmarks/skip link, mobile menu focus return, safe optional links, loading contact, axe, and main focus |
| Scope review | Inspect changed paths against UI-003 ownership | Customer shell path and focused tests only; no feature/server/admin/route changes |
| Completion status | Re-read UI-003 acceptance and completion gate | In-progress until full suite and task commit |

## 10. Observed UI-003 Completion Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Customer shell component/a11y | `node --test src/shared/ui/shell/customer/ui-003.component.test.js` using Node 24 | 5 passed, 0 failed |
| Focused UI suite | `PATH=<Node 24 runtime> npm run test -- ui` with the existing child-process helper under the authorized elevated boundary | 35 passed, 0 failed |
| Foundation regression | `PATH=<Node 24 runtime> npm run test -- foundation` | 96 passed, 0 failed |
| Lint/build/audit | Node 24 `npm run lint`; `npm run build`; `npm audit --json` | Passed; zero vulnerabilities; Vite built 69 modules |
| Whitespace/docs | `git diff --check`; required documentation validator | Passed |
| Completion status | UI-003 acceptance/completion gate review | Done; UI feature remains 3/4 and AC-UI-002 remains shared until UI-004 completes the responsive matrix |

## 11. Observed UI-003 Remediation Evidence — 2026-10-28

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Customer breakpoint/focus behavior | `node --test src/shared/ui/shell/customer/ui-003.component.test.js` using Node 24 | 6 passed, 0 failed; includes an open mobile menu transitioning at `md` with focus moved to `#main-content` |
| Focused UI suite | `PATH=<Node 24 runtime> npm run test -- ui` | 40 passed, 0 failed |
| Foundation regression | `PATH=<Node 24 runtime> npm run test -- foundation` | 97 passed, 0 failed |
| Lint/build | Node 24 `npm run lint`; `npm run build` | Passed; Vite built 69 modules |
| Visual QA | Local Vite specimen and browser inspection at 390×844, 768×1024, 1440×900, plus CSS 200% zoom with English and long Arabic copy | Menu opened/closed with Escape, no observed horizontal overflow, screenshots saved under `AI-DOCS/02-FEATURES/design-system-app-shell/evidence/ui-003-remediation-*` |
| Completion status | Re-read UI-003 remediation scope and acceptance | Corrective UI-003 work is ready for its local commit; UI-004 remediation is not included |

## 3. Feature Verification

| Feature | Full Suite | Integration Scenarios | Build Required | Merge-Ready Evidence |
|---|---|---|---|---|
| FND | platform/migration/storage/error suite | one-process runtime and failure recovery | yes | AC-FND-001–004 plus runbook |
| UI | component/a11y/responsive suite | representative feature consumers | yes | AC-UI-001–003 plus visual matrix |
| AUTH | auth/security/isolation suite | CART/ORD/admin guards | yes | AC-AUTH-001–003 |
| CAT | catalog/filter/admin/upload suite | HOME/CART/ORD contracts | yes | AC-CAT-001–003 |
| SET | settings/privacy suite | footer/checkout/WhatsApp projections | yes | AC-SET-001–002 |
| HOME | public/admin/limit suite | CAT navigation/flags and UI shell | yes | AC-HOME-001–002 |
| CART | persistence/readiness/isolation suite | CAT changes and ORD handoff | yes | AC-CART-001–002 |
| ORD | order/payment/state/job/E2E suite | all eight scenarios in integration plan | yes | AC-ORD-001–005 |
| CUS | projection/privacy/query suite | AUTH/ORD read contracts | yes | AC-CUS-001–002 |
| ADM | route/metric/admin E2E suite | all admin owner routes/contracts | yes | AC-ADM-001–002 |

## 4. Project and Release Verification

Run clean install, lint, all unit/component/integration/E2E tests, migrations on empty and prior schema, production build/start, health/SPA/API probes, responsive/accessibility/security smoke matrices, upload/session persistence checks, backup/rollback review, and the documentation validator. Confirm the source tree contains no accidental generated scaffold from planning work.

## 5. Unavailable Checks and Required Blockers
### DOCS-BEFE-001 — Delivery-lane documentation refactor

Required evidence: documentation validator passes; every planned task appears in workstreams and branch plan; AUTH and later tasks map to exactly one BE, FE, or INT workstream; parallel BE/FE allowed paths are disjoint; each feature has an INT gate; API-delayed FE behavior remains fixture-only and cannot make a feature merge-ready; `git diff --check` passes; no application source or dependency file changes.

## 4. Unavailable Checks and Required Blockers

No check is assumed available until its FND task creates the command. A task requiring a missing command remains `blocked` or `in-progress`; it cannot be marked done. Hostinger deployment smoke and production backups require credentials/environment and explicit user authorization. A-001 through A-007 must be confirmed or explicitly accepted before the task that depends on each.

## 5. Observed FND-001 Development Evidence — 2026-10-20

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused unit | `npm run test -- foundation` | 4 tests passed, 0 failed; rerun outside process sandbox for complete test output |
| Focused HTTP integration | `npm run test:integration -- foundation` | 8 tests passed, 0 failed; loopback access required outside sandbox |
| Lint | `npm run lint` | Exit 0 |
| Client build | `npm run build` | Exit 0; 17 modules; generated HTML and JS in ignored `dist/`; server stays source JavaScript |
| Runtime smoke | `node /tmp/press-fnd-smoke.mjs`; reproduction procedure in FND handoff | Dev Vite entry/discovery/API proxy and empty React render pass; actual production entry serves build/assets/SPA/health; API, missing assets and hidden paths excluded; SIGTERM shutdown exit 0 |
| Typecheck | No typecheck script exists in approved JavaScript base | Not run; no TypeScript added |
| Supplemental audit | `npm audit --json` | Exit 1; one moderate pre-existing Vite advisory GHSA-698v-4r3x-3vcv |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2: script absent; mandatory BLOCKER; command unchanged |

Evidence covers FND-001 runtime development only. Database integration, complete HTTP/security/configuration infrastructure, storage, observability, feature-wide acceptance, and deployment verification remain with later tasks. A-008 records the initial manifest filename/export convention. No acceptance checkbox or task completion is inferred from these passing checks.

## 6. Observed FND-001 Backend Fix Evidence — 2026-10-21

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Unit | `npm run test -- foundation` | 22/22, 3 suites, no skips; 18 new server manifest tests plus 4 existing tests; elevated rerun for individual results |
| HTTP integration | `npm run test:integration -- foundation` | 10/10, no skips; includes invalid ID composition and encoded API/hidden/malformed/single-decoding regressions; temporary fixture teardown hooks |
| Lint/build | `npm run lint`; `npm run build` | Both exit 0; 17 Vite modules; no server compilation step |
| Production smoke | `node /tmp/press-fnd-backend-fix-smoke.mjs` | 17 actual production entry probes pass; graceful SIGTERM exit 0; initial sandbox EPERM followed by authorized elevated pass |
| Whitespace/environment | `git diff --check`; untracked server source whitespace inspection; `git check-ignore server/.env`; `git ls-files -- server/.env`; `git diff --cached --name-only` | Pass; ignored and untracked environment file; empty index; no environment contents accessed |
| Typecheck | No script | Unavailable; not run |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2: script absent; still mandatory blocker; command unchanged |

This supersedes only runtime-fix verification counts, not prior historical evidence or feature completion status. FND-001 remains blocked, no completion commit, no frontend fixes, no later-task work. Full details and raw request reproduction guidance: FND development handoff addendum.

## 7. Observed FND-001 Backend Review Round 2 Evidence — 2026-10-21

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Backend unit | `node --test --test-isolation=none server/src/app/foundation-manifests.test.js server/src/config/foundation.test.js` | 20/20, 2 suites, no skips |
| Backend integration | `npm run test:integration -- foundation` | Before fix: 16 target/method subtests returned 200; 18 failures including parents. After fix: 28/28 including 16 nested subtests; no skips |
| Production routing | `node /tmp/press-fnd-round2-smoke.mjs` | 36 assertions passed, all four confirmed targets GET/HEAD, valid API/SPA/assets, hidden/malformed controls, clean shutdown; authorized elevated rerun after sandbox EPERM |
| Lint/build | `npm run lint`; `npm run build` | Both exit 0 |
| Whitespace/preservation | `git diff --check`; source whitespace inspection; baseline hash and environment metadata comparisons; Git ignore/tracking/index checks | Pass; unrelated work preserved; ignored/untracked environment unchanged; index empty; no environment contents accessed |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Unavailable, exit 2; script absent; command unchanged; mandatory blocker persists |
| Typecheck | No script | Not run |

This evidence addresses only the repeated-leading-separator routing defect. FND-001 remains blocked/uncommitted and 0/6 complete. See development handoff Round 2 addendum for request targets, policy, and reproduction.

## 8. FND-002 Approved Verification Obligations — 2026-10-23

FND-DEC-002 approves backend early-start decisions only; the current instruction is documentation only. FND-001 remains `blocked`, FND-002 remains `not-started`, and completion stays 0/6. The checks below are future obligations, not passing evidence. AC-FND-002 is shared with later owner tasks; this exception does not authorize those tasks or mark the full criterion passed.

| Check | Required Future Procedure | Current Evidence/Status |
|---|---|---|
| Driver/hosting compatibility | Verify exact `mysql2` version against Node and hosting MySQL engine/version, TLS requirements, connection limits, migration privileges, named locks, and InnoDB support | Open; no database connection or hosting verification performed; no values assumed |
| Configuration/pool lifecycle | Test invalid settings, bounded pool/time options, acquisition failure, release, cleanup, and test-database isolation | Not run; use explicitly designated disposable DB/test credentials; never load existing environment files |
| Queries/transactions | Verify parameterized values, commit/rollback, failure cleanup, and safe credential-free errors | Not run; no business schema authorized |
| Migration execution | Empty/upgrade DB tests, deterministic ordering, checksum drift, matching-record skip, and concurrent lock ownership | Not run; ordering must be documented/tested before acceptance |
| Migration interruption/recovery | Verify persistent marker survives failure/interruption, blocks automatic retries, and success finalization is atomic; test recovery only on disposable fixtures | Not run; actual recovery requires explicit inspection, documented evidence, and separate user approval; do not assume DDL rollback |
| Runtime integration | Test initial DB failure before listening, injected health readiness, runtime failure/recovery, and HTTP/pool shutdown cleanup | Not run; only exact paths in FND contracts §2 approved; startup must not run migrations |
| Regression/static checks | Existing `npm run test -- foundation`, `npm run test:integration -- foundation`, `npm run lint`, and `npm run build` during authorized implementation | Not run for this documentation-only change; historical evidence above is not a new run |
| Mandatory documentation validation | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Attempted for this documentation change: exit 2, script absent; did not run/pass; mandatory completion blocker unchanged |

Manual consistency/diff review does not replace the mandatory validator. No completion claim or completion commit is authorized. FND-003 HTTP/validation, FND-005 shared observability/performance, authentication, frontend, and feature-specific scenarios remain outside this exception.

## 9. Observed FND-002 Fix Round 1 Evidence — 2026-10-23

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused transaction/cleanup | `node --test --test-isolation=none server/src/platform/db/foundation-database.test.js server/src/platform/db/testing/disposable-mysql.test.js` | 16 passed, 0 failed, 2 suites; terminal deadlock-shaped failure, caught failure, queued cancellation, nested/concurrent context, and cleanup failure paths |
| Foundation unit regression | `npm run test -- foundation`; detailed rerun with `node --test --test-isolation=none` and the seven unit files | Exit 0; detailed rerun 43 passed, 0 failed, 7 suites, no skips |
| Real DB + HTTP integration | `env FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration -- foundation` | 43 passed, 0 failed, 2 suites, no skips; isolated MySQL 8.4.11; nested writes absent after outer rollback; caught transaction failure remains terminal |
| Disposable cleanup inspection | Post-run `/tmp/press-fnd002-mysql-*` and owned-process inspection | No directory or matching MySQL process remained after passing unrestricted run |
| Lint/build/whitespace | `npm run lint`; `npm run build`; `git diff --check` | Exit 0; Vite built 17 modules; whitespace clean |
| Environment/index protection | `git check-ignore server/.env`; `git ls-files -- server/.env`; `git diff --cached --name-only` | Environment file ignored and untracked; index empty; contents never accessed or loaded |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2; prescribed script absent; validation did not run or pass; command unchanged |

The first sandboxed integration attempt was interrupted after loopback denial and left one private test directory; after confirming no associated process, that exact directory was removed. This is failure-path evidence, not a passing run. The unrestricted rerun above is the passing integration evidence and cleaned up completely. FND-002 remains `in-progress` pending independent re-review and mandatory documentation validation; no completion or commit.

## 10. FND-002 Independent Review and User-Observed Host Verification — 2026-10-23

Evidence provenance is explicit below. Earlier records remain historical evidence. This entry records results already reported in this chat; no application tests, build, database connection, migration, or cleanup were executed during this documentation update.

| Check | Exact command/procedure | Observer and observed result |
|---|---|---|
| Host disposable MySQL + HTTP integration | From project root: `env TMPDIR=/tmp FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration -- foundation` | User executed on the Ubuntu host and reported MySQL 8.4.11; 43 passed, 0 failed, 0 skipped, 2 integration suites, exit 0. Codex did not execute or directly observe this host run. |
| Host cleanup | User independently checked host processes, temporary directories, and integration-test workers after the run; exact inspection commands/output were not supplied | User reported system MySQL still running as PID 1661; no disposable MySQL processes, `/tmp/press-fnd002-mysql-*` directories, or integration-test Node workers remained. These are user-observed results, not a fresh Codex host inspection. |
| Independent unit regressions | `node --test --test-isolation=none server/src/app/foundation-manifests.test.js server/src/config/database-config.test.js server/src/config/foundation.test.js server/src/platform/db/foundation-database.test.js server/src/platform/db/foundation-migrations.test.js server/src/platform/db/testing/disposable-mysql.test.js src/app/foundation.test.js` | Previously executed directly by Codex in this review chat: 49 passed, 0 failed, 0 skipped, 7 suites. Includes terminal transaction failure, queued cancellation, nested rejection, concurrent top-level transactions, and mocked cleanup/deadline regressions. Not rerun for this documentation update. |
| Independent lint | `npm run lint` | Previously executed directly by Codex: exit 0. Not rerun for this documentation update. |
| Independent production build | `node --input-type=module -e 'import { build } from "vite"; await build({ build: { write: false } });'` | Previously executed directly by Codex: exit 0, 17 modules; production build in memory with artifact writing disabled. This was not an execution of `npm run build`. Not rerun for this documentation update. |
| Independent code review | FND-002 independent re-review Round 3 and mocked failure-path reproductions | Codex verdict PASS WITH WARNINGS; confirmed findings resolved. Live execution remained unavailable to Codex because loopback binding failed with EPERM. The host results above have separate provenance. |
| Mandatory documentation validation | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Executed directly by Codex for this documentation update: exit 2, prescribed script absent. Validation did not run or pass; no replacement or bypass. |

The user's initial report transcribed the host command as `env TMPDIR=/tmp FND_DISPOSABLE_MYSQL_TESTS=1 npm run test -- foundation`. Codex inspected `package.json` and `test.config.js`, identified that this selects unit files, and requested clarification. The user explicitly confirmed the successful run used `test:integration`; the confirmed command is recorded above. The opt-in variable alone does not make the unit command run integration tests.

Coverage boundary: the real-MySQL suite checks transaction rollback/caught failure, nested rejection, migration locking, checksums, interruption markers, and recovery using disposable fixtures. An actual MySQL deadlock is not generated; deadlock-shaped failure is covered by the unit regression. Local MySQL 8.4.11 success does not establish Hostinger engine/version, TLS requirements, connection limits, migration privileges, named-lock/InnoDB support, or deployment compatibility.

FND-002 remains `in-progress`, uncommitted, and formally incomplete. Mandatory documentation validation and the documented hosting/acceptance gates remain unresolved; shared AC-FND-002 and all feature acceptance checkboxes remain unchecked. FND-001 remains `blocked`, completion remains 0/6, and FND-DEC-002 authorizes no FND-003 work.

## 11. Backend Git Handoff Checkpoint — 2026-10-23

User authorization permits a checkpoint and non-force push for frontend handoff only. Section 10 remains the canonical existing verification evidence: 49 prior unit passes (the recorded seven-file suite includes the existing client manifest tests), user-host MySQL 8.4.11 integration 43/43 and cleanup pass, prior independent lint and in-memory production-build pass. No test/build/database/cleanup check is rerun during this Git handoff. Safe Git whitespace, staged-scope and sensitive-file checks are performed separately before commit.

The exact mandatory command remains `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .`; its script is still absent and validation did not run or pass. No substitute, bypass, or waiver is introduced. This backend checkpoint is not formal FND-001/FND-002 acceptance: statuses remain `blocked` and `in-progress`, respectively, completed 0/6, with acceptance checkboxes and hosting/other blockers unchanged. No FND-003 implementation is authorized.

## 12. Observed FND-001 Client Foundation Evidence — 2026-10-26

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Foundation unit regression | `npm run test -- foundation` | 8 passed, 0 failed, 8 test files; includes FeatureActionRegistry invalid/duplicate registration, cleanup, unavailable, pending, success, and failure paths. |
| Foundation integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration -- foundation` with Oracle MySQL 8.4.11 `bin` on `PATH` | 43 passed, 0 failed, 2 suites; includes the real disposable database and HTTP runtime checks. Executed outside sandbox because it binds loopback. |
| Lint/build/whitespace | `npm run lint`; `npm run build`; `git diff --check` | All passed; Vite built 21 modules. |
| Mandatory documentation validation | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Passed. This supersedes the validator availability blocker for current completion work but does not rewrite prior historical failures. |
| Production smoke | Build, start `server/src/server.js` in production with synthetic configuration and an isolated MySQL 8.4.11 fixture; probe health, SPA fallback, referenced asset and API 404; send SIGTERM | Passed: MySQL 8.4.11; health 200; SPA 200; asset 200; canonical JSON API 404; graceful exit 0; fixture shutdown/cleanup passed. Temporary smoke harness remained outside the repository. |

FND-001 passed its required completion gate and AC-FND-001 is checked. The completion commit uses the
planned subject `feat(FND-001): establish modular runtime seams`; its hash is reported after Git creates
it rather than recorded through a circular documentation commit. FND-003 and UI-owned implementation
remain outside this completed task.

## 13. Observed FND-003 HTTP Boundary Evidence — 2026-10-26

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Foundation unit | `npm run test -- foundation` | 11 passed, 0 failed; includes server HTTP, Axios normalization, React Query retry, runtime, database and APP-FND-001 regressions. |
| HTTP integration | `npm run test:integration -- foundation` | 32 passed, 0 failed, 3 suites; disposable MySQL suite explicitly skipped without opt-in. HTTP coverage includes canonical 200/400/404/409/413/422/500 responses. |
| Lint/build | `npm run lint`; `npm run build` | Both passed; Vite 8.3.5 built 68 modules, output JavaScript 248.14 kB (77.08 kB gzip). |
| Dependency audit | `npm audit --json` | Initial three high advisories remediated by compatible body-parser 2.4.0, zod 4.6.7 and Vite 8.3.5 updates; final result 0 vulnerabilities. |
| Response/scope inspection | Integration assertions inspect content types, field errors, request-ID header/body correlation, client-supplied ID rejection, unknown-error sanitization and `/api/v1/shipping` 404. | Passed; no private error detail or shipping implementation observed. |
| Documentation/whitespace | Prescribed documentation validator; `git diff --check` | Passed. |

FND-003 is complete without checking shared AC-FND-002: database completion/acceptance and later
observability evidence remain owned by FND-002/FND-005. The completion commit uses the planned subject
`feat(FND-003): add REST validation and errors`; report its hash after creation rather than adding a
circular documentation-only commit.

## 14. Observed FND-004 Storage Evidence — 2026-10-26

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused storage | `node --test --test-isolation=none server/src/platform/storage/image-storage.test.js server/src/platform/storage/image-storage.integration.test.js` | 11 passed, 0 failed across validation and real-filesystem suites. |
| Security fixtures | JPEG/PNG/WebP fixtures plus malformed bytes, MIME/extension spoofing, GIF, animated WebP, oversized input, strict dimension/pixel limits, traversal paths and unsafe generated IDs | Accepted formats were normalized; every malicious/over-limit case rejected before persistence; temporary roots cleaned. |
| Filesystem/compensation inspection | Persist two images, inspect opaque paths/0600 mode, delete one, run failed and successful owning operations | Exclusive generated paths remained inside the root; targeted delete preserved the sibling; failed owning work removed its new file; successful work retained it. |
| Foundation unit | `npm run test -- foundation` | 12 passed, 0 failed; includes all prior runtime/DB/HTTP/client checks and the storage validation suite. |
| Foundation integration | `npm run test:integration -- foundation` outside the loopback sandbox | 36 passed, 0 failed across four suites; disposable MySQL explicitly skipped without opt-in. Initial sandbox attempt failed only because HTTP listeners received EPERM; storage integration passed in both runs. |
| Lint/build/whitespace | `npm run lint`; `npm run build`; `git diff --check` | Passed; Vite 8.3.5 built 68 modules. |
| Dependency audit | `npm audit --json` | `sharp` 0.35.5 and the complete graph report zero vulnerabilities. The initial sandboxed audit could not resolve the registry; the authorized network rerun passed. |
| Documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Passed. |

FND-004 and AC-FND-003 are complete. The completion commit uses the planned subject
`feat(FND-004): add local image storage adapter`; report its hash after creation rather than adding a
circular documentation-only commit. FND-002 remains in progress, so FND-005 is not ready.

## 15. Observed FND-005 Quality Evidence — 2026-10-27

FND-DEC-004 supersedes only the development dependency restriction above: the user explicitly
approved FND-005 against locally tested FND-002 persistence. FND-002 remains formally incomplete,
shared AC-FND-002 stays unchecked, and FND-006 is not authorized.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused unit | `node --test --test-isolation=none server/src/platform/observability/foundation-observability.test.js tests/helpers/foundation-quality.test.js` | 8 passed, 0 failed, 2 suites. Covers sensitive-field omission, malformed metadata, sync/async sink failure, exactly-once disconnect logging, temporary cleanup, query counts and actual client loading behavior. |
| Focused HTTP | `node --test --test-isolation=none server/src/platform/observability/foundation-observability.integration.test.js` outside sandbox | Final run: 5 passed, 0 failed. Actual correlation/template/500/404/503/recovery inspection, real mid-response disconnect, startup outcomes, sync/async logger failure isolation. |
| Foundation unit | `npm run test -- foundation` | 14 test-file checks passed, exit 0. Node default file isolation reports files here; the focused row reports individual new unit cases. |
| Full foundation integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration -- foundation > /tmp/press-fnd005-integration.log 2>&1` outside sandbox | Final run: 54 passed, 0 failed, 0 skipped, 6 suites, exit 0. Uses isolated MySQL 8.4.11-0ubuntu0.26.04.1. Earlier intermediate run was 52/52 before adding real disconnect/injected logger cases. |
| Representative logs | Inspect captured JSON in focused HTTP tests and real-process foundation output | Timestamp/level/environment, generated request ID, declared `/api/v1/fixture/items/:id`, status/duration and canonical error codes observed. Request values, inbound IDs, cookies, authorization, private exception/SQL strings absent; abort emits 499/REQUEST_ABORTED once. Error-unwound/nested routes may use safe `<unresolved>` rather than a resolved URL. |
| Representative query plans | Disposable-only 100-row quality fixture, two measured parameterized read calls, EXPLAIN of lookup and ten-row page | `const/PRIMARY` lookup and `range/PRIMARY` page; ten rows returned, no filesort; no per-row extra queries. Includes pool/timeout/transaction/migration regressions from existing DB suite. No business-query, hosting-performance or production-data claim. |
| Client performance sanity | Existing React Query client and route manifest through shared harness | Two simultaneous reads execute one query function; explicitly fresh cached read does not refetch; transient failure executes twice, 422 and mutation execute once; manifest collection invokes no page loader. No UI rendering benchmark claimed. |
| Dependencies | `npm ci` | Installed the existing lockfile graph; 238 packages added, 239 audited, zero vulnerabilities reported. Initial focused client test/build failed because local dependencies were stale/missing; both passed after installation. No dependency manifest/lockfile changes. |
| Lint/build | `npm run lint`; `npm run build` | Passed; Vite 8.3.5, 68 modules, JS 248.14 kB / 77.08 kB gzip. |
| Typecheck | Inspect package scripts | No typecheck script in approved JavaScript base; not run. |
| Mandatory documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | **BLOCKED / NOT RUN:** command invocation exited 2 because the script is absent; validation itself did not execute. User confirmed no verified alternative is available and prohibited inventing a path or bypassing validation. Historical passing runs remain unchanged; no substitute or waiver. |

### Failed sandbox run and unresolved cleanup

The initial focused HTTP run failed with `listen EPERM`; the unrestricted rerun passed. The initial
opt-in quality MySQL run inside the sandbox failed after initialization timeout (~32 seconds) and
the Node session did not exit. It was interrupted (exit 130). This is not passing test evidence.
Host process inspection found only the system MySQL PID 1721 plus the test initializer PID 10626:
`mysqld --no-defaults --initialize-insecure --datadir=/tmp/press-fnd002-mysql-pXE2jY/data ...`.
The private root `/tmp/press-fnd002-mysql-pXE2jY` remained. Non-sandbox `kill -TERM 10626` and
`kill -KILL 10626` both failed with Permission denied; `sudo -n kill -KILL 10626` failed because
interactive authentication is required. Do not remove the directory while the initializer is active.
Host-owner intervention must re-check that exact PID/command, stop only this test initializer, then
remove its exact unused private root. No system MySQL signal, application database, environment-file
access, or production operation was performed.

The subsequent unrestricted suites passed and their fixtures returned through normal teardown;
this does not resolve or conceal the earlier sandbox initializer. FND-005 remains `in-progress`
pending the canonical validator and verified cleanup. Planned completion subject is
`feat(FND-005): add safe observability and quality harness`; no completion commit is created.

Final second pass: re-read FND-005/AC-FND-002 and inspected the full tracked diff plus all new
source/tests/helper documentation for scope, secrets, error handling and cleanup. Final unit-file
checks and lint passed again; `git diff --check` passed and index stayed empty. The final prescribed
validator attempt still exited 2. Final unrestricted `ps -C mysqld -o pid,ppid,args` showed only the
unchanged system PID 1721 and the earlier sandbox initializer PID 10626; neither successful suite
left an additional MySQL process. No production smoke/release execution or typecheck is claimed.

The user's subsequent instruction confirms the validator is unavailable and has no verified alternate
path. Record it as BLOCKED / NOT RUN; do not invent a path, bypass validation or mark FND-005 done.
Implementation work has stopped. The user also requires explicit approval for any commit or push,
superseding the normal local completion-commit preauthorization for this task. No commit or push
has occurred; the planned subject above is a reference only, not current authorization.

### FND-005 closeout retry — 2026-10-27

- `git status --short` confirmed the existing unfinished FND-005 changes; branch remains
  `feature/FND-application-foundation`. Existing work was preserved.
- The unchanged prescribed validator invocation again exited 2: script absent. Validation remains
  **BLOCKED / NOT RUN**; no replacement path, new validator or waiver was introduced.
- Unrestricted `ps -C mysqld -o pid,ppid,args` again identified system MySQL PID 1721 and the exact
  test initializer PID 10626 using `/tmp/press-fnd002-mysql-pXE2jY/data`. A directory-only inspection
  confirmed that private root remains. No signals were repeated after the previously documented
  permission denials; no active datadir was deleted.
- FND-005 is `blocked`. Previously passing application checks were not rerun because no code changed
  and those checks cannot resolve the two blockers. No new pass, completion, commit or push claimed.

## 16. FND-002 Closeout Preflight — 2026-10-27

- `git status --short`, current branch and recent history: clean worktree on
  `feature/FND-application-foundation`, HEAD at FND-005 checkpoint `6b8675e`.
- Read FND-002 blockers, DB implementation notes, configuration, connection options and existing
  verification records. No application test rerun is claimed; existing local MySQL 8.4.11 results
  do not verify a hosting provider. No Hostinger account/database connector is available in-session.
- User explicitly answered that hosting is not ready. Hosting engine/version, TLS, connection limits,
  migration-account privileges and named-lock/InnoDB compatibility are **BLOCKED / NOT RUN**.
  No application environment file was read and no existing database was contacted or changed.
- Public documentation research is contextual only: Hostinger's [database-engine article](https://www.hostinger.com/support/1583226-which-database-management-system-is-used-at-hostinger/)
  identifies MariaDB for Web/Cloud, while its [Node.js connection guide](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
  uses MySQL terminology. These pages do not establish this project's actual plan/engine/version.
  Verify the actual target before accepting compatibility; do not silently replace approved MySQL.
- The unchanged prescribed documentation-validator invocation exited 2 because the script is absent.
  Validation itself is **BLOCKED / NOT RUN**, with no alternate path or bypass.
- FND-002 becomes `blocked`. This is a documentation-only blocker record; no code, dependencies,
  TLS settings, database recovery, migrations, application tests/build, commit, push or later task.

## 17. FND-005 Cleanup Resolution and Checkpoint Review — 2026-10-27

### Cleanup provenance

| Item | Observer/executor | Reported result | Current disposition |
|---|---|---|---|
| Node test PID 10580 and disposable initializer PID 10626 | User executed on host and verified | Both safely terminated; neither process remained running | Cleanup process blocker resolved |
| Associated processes/open files for `/tmp/press-fnd002-mysql-pXE2jY` | User inspected on host | Checked before removing the specific private directory | Safe-cleanup verification reported by user |
| Exact private directory | User removed and verified on host | Final verification confirmed directory no longer exists | Directory blocker resolved |

This is **user-executed and host-verified** evidence supplied in chat, not a fresh Codex process,
open-file or filesystem inspection. Exact host commands/output were not supplied. Historical failure
and permission-denial records remain intact; their cleanup-outstanding status is superseded here.

### Static review and remaining gates

- Reviewed exact checkpoint `6b8675e80b4b2252faa97ff17290d1b9a57c00ec` (25-file preservation
  checkpoint), its source/test/tooling changes and FND-005 task/contracts/acceptance records.
  Reviewed allowlisted metadata, request correlation, resolved-path suppression, exactly-once abort
  handling, sync/async sink failure isolation, startup cleanup wiring, test-helper lifecycle,
  client deduplication/retry bounds and disposable fixture query-count/EXPLAIN assertions.
- No additional blocking code issue identified by this static review. This does not establish new
  runtime/host compatibility or replace required checks. Previous 8 focused unit, 5 focused HTTP,
  14 unit-file and 54 integration passes plus lint/build remain prior evidence, not new runs.
- **FND-005 mandatory-check blocker:** original documentation validator unavailable,
  **BLOCKED / NOT RUN**. No alternative script/path, bypass or inferred pass.
- **Shared foundation acceptance:** AC-FND-002 remains unchecked pending FND-002 acceptance,
  including unavailable-hosting verification. FND-DEC-004 permits FND-005 development only; it does
  not complete FND-002 or shared/full-feature acceptance. No new dependency waiver is inferred.
- **Completion procedure:** `6b8675e` is a checkpoint, not the completion commit. Mandatory gates
  must pass before completion documentation/commit, and explicit user approval remains required.
- Live MySQL tests must not be rerun until explicitly authorized again. No tests were rerun for this
  review. No application code, commit, push or FND-006 changes/actions. Existing uncommitted FND-002
  documentation changes are preserved. Recommended next action: restore the original validator and
  run its exact prescribed command; reconcile the open acceptance gates before completion approval.
- Documentation-only checks: `git diff --check` passed. The prescribed validator command was
  attempted unchanged and exited 2 because the file is absent; validation itself remains
  **BLOCKED / NOT RUN**. No test, MySQL process or database connection was started.

## 18. FND-006 Local Production Preparation — 2026-10-27

FND-DEC-005 records explicit local-development approval while FND-002/FND-005 remain blocked.
Scope is code/runbook preparation, not acceptance or release. The earlier user-executed,
host-verified FND-005 cleanup remains resolved. Existing uncommitted FND-002/FND-005 delivery notes
were preserved. No live MySQL rerun, remote operation, commit or deployment was authorized/performed.

| Check | Exact command/procedure | Observed result and boundary |
|---|---|---|
| Clean dependency installation | `npm ci` | Exit 0; 238 packages added, 239 audited; zero vulnerabilities reported. Existing lockfile/dependency versions retained. This is install evidence in the current working checkout, not a claim of a clean-checkout release. |
| Focused config | `node --test --test-isolation=none server/src/config/foundation-production-config.test.js` | 3 passed, 0 failed. Explicit inputs, canonical writable-root/probe cleanup; missing secret, unsafe origin, relative/absent/file/source/symlinked-source roots rejected without echoing inputs. |
| Local production | `npm run test:production` outside sandbox | 4 passed, 0 failed; builds actual Vite output and uses production startup/HTTP with an explicitly fake DB. One process serves built SPA/asset/API readiness; missing assets/uploads and encoded upload namespace yield safe 404. Valid opaque image GET/HEAD returns original normalized bytes across two local starts; symlink/directory/private files and unsupported methods rejected. |
| Secret-boundary check | Production test launches Vite into a separate temporary output with synthetic SESSION_SECRET/MYSQL_PASSWORD/APP_ORIGIN/UPLOAD_ROOT | Build passed; produced HTML/assets contain neither the synthetic values nor inspected server-only import/config markers. No real credentials/environment file was used. This is a bounded fixture check, not a universal static security proof. |
| Foundation unit regression | `npm run test -- foundation` after clean install | 15 test-file checks passed, exit 0. Default Node isolated-run summaries report files here, not individual cases. Includes the new production config suite. |
| Foundation HTTP/platform regression without live MySQL | `FND_DISPOSABLE_MYSQL_TESTS=0 npm run test:integration -- foundation > /tmp/press-fnd006-no-mysql-integration.log 2>&1` outside sandbox | 45 passed, 0 failed, 7 suites; the disposable MySQL and quality query-plan suites explicitly skipped with their opt-in explanations. The Node summary says skipped 0 because skipped suites have no instantiated tests; this is not evidence that real DB checks ran. No live MySQL tests executed. |
| Lint/build | `npm run lint`; `npm run build` | Exit 0. Vite 8.3.5, 68 modules, JS 248.14 kB / 77.08 kB gzip. Production script also rebuilt successfully. |
| Sandbox limitation | Initial `npm run test:production`, then detailed `node --test --test-isolation=none tests/e2e/foundation-production.integration.test.js` | Initial file-level failure; detailed run showed two HTTP cases blocked by `listen EPERM`, while config-failure/bundle cases passed. Authorized unrestricted rerun passed all four. No MySQL initialization was attempted. |
| Typecheck | Inspect approved root scripts | No typecheck script; not run. No TypeScript/framework/dependency migration. |
| Mandatory documentation validator | Unchanged `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Invocation exits 2, file absent; validation **BLOCKED / NOT RUN**. No fabricated path/script or waiver. |

### Still unverified / not accepted

- FND-002 hosting engine/version, driver/TLS/connection/privilege/InnoDB/named-lock acceptance;
  shared AC-FND-002 and FND-005 mandatory-validator closeout.
- Real DB empty/upgrade migrations and actual production-entry smoke under current production
  configuration. Live MySQL reruns require fresh explicit user authorization; local fake wiring
  cannot substitute for them, and prior live results are not represented as fresh runs.
- Actual hosting selection, native module compatibility, runtime port/proxy behavior, HTTPS,
  quotas, durable upload location and persistence through provider deployment cleanup.
- AUTH secure-cookie/CSRF/origin behavior and actual sessions persisting across restart. FND-006
  only validates session-secret presence/origin shape; it implements no auth/session behavior.
- Real database/upload backup, restore and schema-compatible rollback execution, plus host log
  retention/rotation/access. The [runbook](hostinger-runbook.md) is a procedure, not executed evidence.

FND-006 remains `blocked`, AC-FND-004 unchecked, completed 3/6, feature not merge-ready. Planned
subject `chore(FND-006): add Hostinger production shape` is a reference only; no commit authorized.

## 19. Observed FND-001 React Router Amendment Evidence — 2026-10-30

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Manifest and RouterView unit checks | `npm run test -- foundation` | 94 passed, 0 failed across 16 suites. Covers dynamic route validation, ambiguous signature rejection, static and dynamic React Router rendering, unknown blank route, and lazy manifest collection. |
| Runtime integration | `npm run test:integration -- foundation` | 48 passed, 0 failed across 7 suites; disposable-MySQL/query-plan suites were explicitly skipped without opt-in. Production fallback verifies `/products/fixture` and `/admin/orders/fixture` with GET and HEAD while API paths remain reserved. |
| Local production wiring | `npm run test:production` | 4 passed, 0 failed. Fake-database production test rebuilt and served the SPA/assets/API boundary; it is not hosting or live-MySQL acceptance evidence. |
| Static checks | `npm run lint`; `npm run build`; `npm audit --json` | All exit 0. Vite 8.3.5 built 77 modules (286.04 kB JS, 89.97 kB gzip); audit reports zero vulnerabilities after adding `react-router-dom` 7.18.5. |
| Whitespace and documentation | `git diff --check`; `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Both exit 0; documentation validator reports `PASS: generated project documentation is structurally valid`. |

This corrective FND-001 amendment preserves the feature's 3/6 completion count. It does not resolve the
existing FND-002, FND-005, or FND-006 blockers and does not authorize a merge or release.

## Observed AUTH-004 Frontend Evidence — 2026-10-31

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Phone/API unit tests | Node 24 `node --test src/features/auth/api/auth-api.test.js` | Egyptian local and `+20` normalization plus safe canonical field-error mapping passed. |
| Component/a11y | Node 24 `node --test src/features/auth/auth-004.component.test.js` | Customer registration validation/focus, safe credential failure, unauthorized Account recovery, and axe check passed against AUTH contract fixtures. |
| Focused suite | Node 24 `npm run test -- auth` | Passed with the AUTH tests and existing selected test set. |
| Lint/build | Node 24 `npm run lint`; `npm run build` | Passed; Vite emitted lazy `AuthPages` route chunk. |
| Responsive/manual | In-app browser DOM inspection of `/register`, `/admin/login`, and `/login` at 375, 768, and 1440px | No horizontal overflow; mobile form is before the editorial identity section. The 375px constrained layout is the available local zoom-equivalent check. |
| Completion status | Re-read AUTH-004 acceptance and FE completion gate | Done as fixture-only FE work; `WS-AUTH-FE` is `ready-for-integration`, not feature completion. |

Second pass: re-read FND-006/AC-FND-004 and reviewed tracked changes plus new configuration,
upload-serving code, tests and runbook for ownership, secret exposure, path handling and cleanup.
`node --version` reported v24.18.1; `git diff --check` passed. Lockfile, DB/AUTH/client source
unchanged; index empty. The final unchanged validator invocation still exited 2. No new dependency,
live MySQL, real hosting/session smoke, full-feature acceptance or completion claim.

## 2026-12-21 — AUTH-004 integration review

Node v24.24.0: node --test src/features/auth/api/auth-api.test.js src/features/auth/auth-004.component.test.js src/features/auth/manifest.test.js passed 7/7 after correcting the multiple-alert query and test cache timers. npm run test -- auth passed 25/25. npm run lint, npm run build, git diff --check, and the prescribed documentation validator passed. This is fixture-only FE evidence. AUTH-005 and live security verification remain open.

## 20. FND-005 Closeout Attempt and FND-002 Acceptance — 2026-11-02

Branch: `feature/FND-application-foundation`, baseline `aa61d3f`. Node v24.18.1.
FND-DEC-007 records explicit user acceptance of FND-002; this is not a newly observed hosting pass.
The branch is behind main; no merge/rebase or removal of main's later UI/routing changes occurred.
Existing stash was inspected read-only and remains untouched.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused logger/helpers/HTTP | `node --test --test-isolation=none server/src/platform/observability/foundation-observability.test.js tests/helpers/foundation-quality.test.js server/src/platform/observability/foundation-observability.integration.test.js` | Initial sandbox: 9 pass, 8 HTTP failures due to listen EPERM. Authorized unrestricted rerun: 17 passed, 0 failed, 3 suites. |
| Foundation unit | `npm run test -- foundation` | Initial sandbox: 15 files pass, selection test fails. Detailed `node --test --test-isolation=none tests/helpers/foundation-test-selection.test.js` identified spawnSync npm EPERM. Authorized unrestricted rerun: 92 tests passed, 0 failed, 16 suites. Cleanup selection uses fake processes only. |
| Non-live integration | `FND_DISPOSABLE_MYSQL_TESTS=0 npm run test:integration -- foundation` outside sandbox | 48 passed, 0 failed, 7 suites. Disposable MySQL and query-plan suites explicitly skipped; no live database operation. Includes four production fake-DB cases and synthetic secret-bundle fixture. |
| Lint | `npm run lint` | Exit 0. |
| Build | `npm run build` | Exit 0; Vite 8.3.5, 68 modules, JS 248.14 kB / gzip 77.08 kB. |
| Typecheck | Inspect package scripts | No typecheck script in approved JavaScript base; not run. |
| Original documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Invocation exit 2: script absent; validation BLOCKED / NOT RUN. No alternate validator invented. |

Second pass: reviewed the complete seven-document diff, task acceptance criteria and remaining
runbook gates. `git diff --check` passes. Only FND documentation changed; application source,
dependencies, acceptance checkboxes and the existing stash are unchanged. No staging or commit.

No FND-005 completion commit. AC-FND-002 remains unchecked pending the mandatory closeout.
FND-006 production wiring is locally tested; actual host/database/session persistence,
backup/restore and remaining runbook checks are not executed evidence. AC-FND-004 remains unchecked.

## 21. User Acceptance Boundary — 2026-11-02

FND-DEC-008 records the user's acceptance of remaining FND task accounting for AUTH development.
No new verification ran for this decision. Original documentation validation remains BLOCKED / NOT RUN;
no acceptance checkbox, live hosting/session check, backup/restore check or release gate is marked passed.
Commit and push still require explicit user approval. Historical evidence above remains unchanged.

## 22. AUTH-001 Local Implementation Evidence — 2026-11-02

Baseline: frozen `origin/feature/AUTH-integration` at `4e92f8f`; working branch `work/AUTH-backend`.
User accepts all FND tasks for downstream development under FND-DEC-007/008, reconfirms A-005 and
approves AUTH-DEC-003. FND acceptance notes were preserved in a separate named stash and copied into
the dependency documentation without rewriting this baseline's newer history. Both stashes remain.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused primitives/source migration discovery | `node --test --test-isolation=none server/src/features/auth/repositories/auth-identities.test.js server/src/features/auth/services/auth-core.test.js server/src/features/auth/services/auth-core.integration.test.js server/src/platform/auth/auth-sessions.test.js` | 12 passed, 0 failed, 6 suites. Covers phone/password boundaries, scrypt salts/verification/cost parsing, scoped hashed-token lifecycle, fixed expiry, logout, cookie attributes/duplicates, persistence failure/rotation rollback with a fake repository, safe summaries and source migration discovery. Real-MySQL suite explicitly skipped. |
| Prescribed auth unit | `npm run test -- auth` | Final exit 0: 25 file checks passed, 0 failed. Test-name filter selects AUTH cases; other loaded files are not evidence of all their cases running. Initial attempt failed to import react-router-dom/jsdom because local dependencies belonged to the older FND checkout. |
| Existing dependency restoration | `npm ci` | Exit 0; 316 packages installed from the existing lockfile, 317 audited; six moderate vulnerabilities reported in that locked graph. No audit fix, version or manifest/lockfile change. This is dependency restoration, not a new dependency decision. |
| Non-live auth integration selection | `FND_DISPOSABLE_MYSQL_TESTS=0 npm run test:integration -- auth` | Exit 0, 8 file checks; actual DB constraint/persistence scenario explicitly skipped. Direct focused row above reports the migration-source case separately. |
| Foundation regression | `FND_DISPOSABLE_MYSQL_TESTS=0 npm run test:integration -- foundation` outside sandbox | Exit 0: 49 passed, 0 failed, 7 suites/file groups, including the filtered AUTH file load. Foundation real-MySQL/query-plan suites explicitly skipped; no new live-DB result claimed. |
| Lint/build | `npm run lint`; `npm run build` | Both exit 0. Vite 8.3.5, 78 modules; JS 286.04 kB / gzip 90.00 kB. |
| Typecheck | Inspect approved package scripts | No typecheck script; not run. |
| Live migration/constraint/persistence | Opt-in AUTH MySQL scenario, not executed | NOT RUN; requires explicit authorization and disposable MySQL. Unit/fake transaction checks do not establish actual SQL compatibility, FK/CHECK enforcement or restart persistence. |
| Original documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Invocation exit 2: original script absent; validation BLOCKED / NOT RUN. No replacement path or tool installed; requirements unchanged. |

Reviewed the complete source and documentation changes for ownership, secrets, fixed work factors,
cookie scope, parameterized SQL, atomic rotation and accidental route/bootstrap installation.
AUTH-004 owner acknowledgement and fixture reconciliation for AUTH-DEC-003 are required before INT;
no FE source was modified. AUTH-002/003 endpoints and AUTH-005 live guards/CSRF/rate limits remain
future tasks. AUTH-001 is in-progress, not done; no completion commit or push is authorized.
`git diff --check` passes; dependency manifests/lockfile and acceptance checkboxes are unchanged.

## 23. AUTH-001 Actual Disposable MySQL Evidence — 2026-11-02

Scope: remaining AUTH-001 verification authorized by the user's request after the missing actual
MySQL tests were reported. Branch remains work/AUTH-backend with all prior work preserved.
No existing/application database or environment file was used. Only a private synthetic fixture
was initialized through the existing helper; no platform/helper code was modified.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Runtime / database binary | `node --version`; `mysqld --version` | Node v24.18.1; MySQL 8.4.11-0ubuntu0.26.04.1, Ubuntu build. |
| Initial actual DB verification | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/services/auth-core.integration.test.js` outside sandbox | 2 passed, 0 failed, 0 skipped, 2 suites. Empty identity schema, populated upgrade/session migration, repeat migrations, constraints, scoped session lifecycle and failed-rotation rollback passed. |
| Final focused suite | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/repositories/auth-identities.test.js server/src/features/auth/services/auth-core.test.js server/src/features/auth/services/auth-core.integration.test.js server/src/platform/auth/auth-sessions.test.js` outside sandbox | 13 passed, 0 failed, 0 skipped, 6 suites. Real-DB case now closes/recreates the pool as well as the service before reading the persisted session; diagnostic confirms MySQL 8.4.11. |
| Fixture cleanup | `ps -C mysqld -o pid,ppid,comm`; `ls -d /tmp/press-fnd002-mysql-*` before/after runs | No mysqld process before or after; after each completed run, no matching temporary root. Commands with no matches return nonzero; those results establish absence, not a test failure. Fixture teardown itself completed without error. |
| Lint after test improvement | `npm run lint` | Exit 0. No application source or dependency change in this closeout attempt; previous build and local regression evidence remains in §22 and was not rerun. |
| Original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Invocation exit 2: original script still absent. Validation BLOCKED / NOT RUN; no fabricated tool/path or acceptance-requirement change. |

The real-DB NOT RUN status in §22 is historical and superseded for the tested local MySQL scenarios.
This is not actual Hostinger compatibility, production backup/restore or full HTTP AUTH acceptance.
AUTH-001 remains blocked on the original mandatory documentation validator and has no completion
commit; explicit no-commit/no-push restriction remains in force. AUTH-002 was not started.

## 24. AUTH-002 Customer APIs and FND Composition Amendment — 2026-11-02

Branch: work/AUTH-backend; baseline published AUTH-001 checkpoint 9b86081. User approved the
AUTH-002 development exception AUTH-DEC-004 and coordinated FND owner/AUTH consumer amendment
AUTH-DEC-005 / FND-DEC-009. Shared source changes are limited to the loader/startServer and their
existing tests. No FND DB interface, dependency, FE source or unrelated feature source changed.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused manifests/validation/repositories | `node --test --test-isolation=none server/src/app/foundation-manifests.test.js server/src/features/auth/services/auth-customer-input.test.js server/src/features/auth/repositories/auth-identities.test.js` | 24 passed, 0 failed, 4 suites. Static/array/factory/context compatibility, pre-factory rejection and input boundaries. Subsequent full unit run includes the lint-corrected validator. |
| Initial actual customer HTTP/DB | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/routes/auth-customer.integration.test.js` outside sandbox | 3 passed, 0 failed, 0 skipped, 2 suites on MySQL 8.4.11. Default manifest/startServer mounts and app restart; duplicate registration/race; atomic identity/session rollback; origin/media/validation and storage outage boundary. |
| Final AUTH actual HTTP/DB regression | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/routes/auth-customer.integration.test.js server/src/features/auth/services/auth-core.integration.test.js` outside sandbox | 5 passed, 0 failed, 0 skipped, 4 suites. Includes added real admin-token rejection/customer-logout isolation and existing core migrations/FK/session constraints. MySQL 8.4.11 diagnostic emitted; no application DB. |
| Full unit suite | `npm run test` outside sandbox | 136 passed, 0 failed, 24 suites. Includes existing UI/foundation and AUTH units. Existing JSDOM canvas-not-implemented notices appeared during axe tests; assertions passed, no dependency added. |
| Foundation non-live HTTP/platform regression | `FND_DISPOSABLE_MYSQL_TESTS=0 npm run test:integration -- foundation` outside sandbox | 50 reported passing checks, 0 failures. AUTH integration files loaded under the foundation name filter; actual AUTH scenarios are evidenced by the final focused row instead. Foundation live-MySQL/query-plan suites explicitly skipped here. |
| Lint | `npm run lint` | Initial no-control-regex violation in name validation was corrected using bounded code-point checks; rerun exit 0. No rule disabled. |
| Build | `npm run build` | Exit 0; Vite 8.3.5, 78 modules, JS 286.04 kB / gzip 90.00 kB. |
| Typecheck | Inspect approved package scripts | Not available; JavaScript base retained. |
| Cleanup | `ps -C mysqld -o pid,ppid,comm`; `ls -d /tmp/press-fnd002-mysql-*` after final focused live suite | No running mysqld process or matching private MySQL fixture root remained. Test teardown completed without failure. |
| Original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Required original script remains unavailable; validation BLOCKED / NOT RUN. No alternative installed or acceptance requirement changed. |

Verification covers customer API behavior and explicit development exceptions only. AC-AUTH-001
still requires client/UI integration evidence; AC-AUTH-002/003, admin APIs/bootstrap, full abuse
rate limits, browser CSRF/origin and cross-feature security remain their later owner tasks/gates.
No acceptance checkbox or task completion claim. AUTH-002 is blocked on original documentation
validation, not the now-approved shared amendment. No completion commit or additional push.

Second pass: re-read AUTH-002 and AC-AUTH-001/003, reviewed the full tracked diff and new manifest,
router, service, validator and tests for scope, safe DTOs/errors, transaction rollback, cookie/origin
handling and debug/secret artifacts. `git diff --check` passes; package/lockfile and client source
are unchanged. Existing stashes remain untouched. No further task or remote write was performed.

## 25. User-Requested Full Code Verification — 2026-11-02

Scope: explicit user request to test the current AUTH/FND work on work/AUTH-backend. Existing
uncommitted implementation/documentation was preserved; no source/test or dependency changes.
All database scenarios used their own synthetic disposable MySQL fixtures, not an application DB.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Full unit | `npm run test > /tmp/press-auth002-full-unit-20261102.log 2>&1` outside sandbox | Exit 0; 136 tests passed, 0 failed, 0 skipped, 24 suites. |
| Full integration with actual disposable MySQL | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-auth002-full-integration-20261102.log 2>&1` outside sandbox | Exit 0; 66 tests passed, 0 failed, 0 skipped, 11 suites. AUTH customer HTTP/core scenarios, FND real DB migrations/transactions/lifecycle, HTTP/errors/observability/storage, fake-DB local production and real DB indexed query-plan sanity all ran. MySQL 8.4.11-0ubuntu0.26.04.1. |
| Lint | `npm run lint` | Exit 0. |
| Build | `npm run build` | Exit 0; Vite 8.3.5, 78 modules; JS 286.04 kB / gzip 90.00 kB. |
| Cleanup | `ps -C mysqld -o pid,ppid,comm`; `ls -d /tmp/press-fnd002-mysql-*` | No mysqld process before/after; no matching private fixture root after completion. No unrelated process was signaled or existing DB modified. |
| Whitespace | `git diff --check` | Exit 0. |
| Original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Invocation exit 2: original script absent. Validation remains BLOCKED / NOT RUN; no replacement/waiver. |
| Typecheck | Inspect package scripts | No typecheck command in approved JavaScript base; not run. |

This supersedes earlier skipped local-MySQL regression evidence only for scenarios actually present
in this suite. It is not AUTH-003/004/005 acceptance, live browser/Hostinger/backup verification or
permission to advance tasks. AUTH-001/AUTH-002 remain blocked on original docs validation, no
acceptance checkboxes promoted, no completion commit/checkpoint/push or subsequent implementation.

## 26. AUTH-003 Implementation and Verification — 2026-11-02

Scope: only AUTH-003 BE on work/AUTH-backend, HEAD 7f3849fa333bf19c9b0381dad00a04662e7b5e0e.
User-approved AUTH-DEC-007/008 and FND-DEC-010 permit early development and bounded config/ESLint
amendments. AUTH-001/002 remain blocked; no acceptance requirement is waived. No completion,
commit, push, merge, deploy, dependency, migration file, frontend implementation or later task.
All executed DB operations targeted newly created disposable fixtures with synthetic inputs;
no existing application database connection or server/.env read was performed.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Focused AUTH-003 | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/config/admin-bootstrap-config.test.js server/src/features/auth/services/auth-admin-bootstrap.test.js server/src/features/auth/routes/auth-admin.integration.test.js > /tmp/press-auth003-focused-final-20261102.log 2>&1` outside sandbox | Exit 0; 9 tests, 4 suites, 0 failures/skips. |
| Full unit | `npm run test > /tmp/press-auth003-full-unit-20261102.log 2>&1` outside sandbox | Exit 0; 140 tests, 26 suites, 0 failures/skips. |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-auth003-full-integration-20261102.log 2>&1` outside sandbox | Exit 0; 71 tests, 13 suites, 0 failures/skips, including actual MySQL, HTTP and CLI subprocesses. |
| Lint | `npm run lint` | Exit 0, including authorized bootstrap CLI coverage. Log /tmp/press-auth003-lint-20261102.log. |
| Build | `npm run build > /tmp/press-auth003-build-20261102.log 2>&1` | Exit 0; Vite 8.3.5, 78 modules, existing JS bundle 286.04 kB / gzip 90.00 kB. |
| Whitespace | `git diff --check` and inspection of new files | Passed at implementation review; rechecked after documentation update. |
| Original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2, original script absent; BLOCKED / NOT RUN. No replacement installed or waiver. |
| Typecheck | Existing package scripts inspected | No typecheck in approved JavaScript project; not run. |
| Host cleanup | Host `ps` with exact task PIDs and /tmp fixture-root inventory | BLOCKED for initial sandbox attempt; details below. Successful unrestricted runs did not leave additional fixtures. |

### Verified behavior and second pass

Real CLI creates and repeats without exposing protected values; argument/config errors are rejected
before DB construction, pools close on validation/storage failures, and close failure suppresses
success output. Real DB checks confirm unchanged hashes/timestamps/sessions on matching rerun or
mismatched phone/password, normalized-phone idempotency, concurrent same-identity reconciliation,
and refusal of a competing identity without overwriting the winner.

HTTP checks cover absent/wrong credentials, safe adminId-only DTO, separate customer/admin
credentials/cookies, 401 absent/expired vs 403 valid customer-only current-session, admin precedence,
wrong-scope/duplicate cookies, eight-hour absolute expiry, transactional rotation and rollback on
session-insert failure, actual application restart persistence, idempotent logout, unrelated-session
preservation, customer/admin logout isolation, production clear-cookie flags, origin/media/body
validation, no public admin registration, no-store router responses, and safe storage failures with
no premature cookie issuance/clearing. Existing unit cookie tests cover production issuance flags.
Log assertions exclude credential values, raw tokens and DB failure detail. Static review confirms
no password arguments, credential interpolation, automatic bootstrap, migration invocation,
credential UPDATE path or new runtime pool. Re-read AUTH-003, AC-AUTH-002 and linked policies;
reviewed complete source/test/tooling diff and new files for scope, debug artifacts and regressions.
Rate limiting, reusable cross-feature guards and full browser/security acceptance remain AUTH-005.
No AUTH acceptance checkbox is marked passed.

### Initial failures and outstanding cleanup

The initial sandbox command was:
`FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/routes/auth-admin.integration.test.js > /tmp/press-auth003-focused-integration-20261102.log 2>&1`.
HTTP failed with listen EPERM. Four MySQL initializer attempts timed out (about 32 seconds each)
and left confined initializer processes alive; successful unrestricted reruns are separate evidence.
An unrestricted initial run also exposed an incorrect test expectation (422 for null JSON); corrected
the test to expect FND's existing strict-parser 400, then focused/full runs passed. No FND transport
behavior was changed. Parser failures occur before feature middleware; no-store assertions apply
to responses within the AUTH routers, as in AUTH-002.

Verified ownership before attempting cleanup:

| Initializer PID | Parent test runner | Exact owned fixture root |
|---:|---:|---|
| 52655 | 52638 | /tmp/press-fnd002-mysql-NF6qMt |
| 52757 | 52638 | /tmp/press-fnd002-mysql-wUt0ZN |
| 53141 | 52638 | /tmp/press-fnd002-mysql-CISByl |
| 53386 | 52638 | /tmp/press-fnd002-mysql-mW63M8 |

All four command lines are mysqld --initialize-insecure for the matching root/data, not running
application DB instances. Host signal attempt failed PermissionError (errno 13). The initializer
security label is /usr/sbin/mysqld//&bwrap//&unpriv_bwrap (enforce). `sudo -n kill -TERM 52655 52757
53141 53386` failed because interactive authentication is required. Interrupting the original tool
session returned exit 130 but subsequent host inspection still found parent 52638 and four active
initializers. No active fixture directory was removed. Unrelated system MySQL PID 1719 (mysql user,
started before this work) was neither connected to nor signaled. No passwords were requested,
provided as arguments or printed. No unrelated process was terminated.

Host operator action remains: re-identify these exact task-owned PIDs/command lines to avoid PID
reuse, stop only those initializers/test runner with appropriate privileges, then remove only these
four roots after confirming their processes have stopped. Re-run the host process/root inventory.
Do not terminate PID 1719 or delete another test's fixtures. Until observed cleanup succeeds,
AUTH-003 remains blocked on cleanup as well as the original documentation validator.

### Files and independent-review handoff

New files:
- scripts/bootstrap-admin.js
- server/src/config/admin-bootstrap-config.js
- server/src/config/admin-bootstrap-config.test.js
- server/src/features/auth/services/bootstrap-admin.js
- server/src/features/auth/services/admins.js
- server/src/features/auth/services/auth-admin-bootstrap.test.js
- server/src/features/auth/routes/admin-routes.js
- server/src/features/auth/routes/auth-admin.integration.test.js

Modified source/tests/tooling:
- server/src/features/auth/manifest.js
- server/src/features/auth/repositories/identities.js
- server/src/features/auth/routes/customer-routes.js (export existing boundaries for reuse)
- server/src/features/auth/routes/auth-customer.integration.test.js (remove obsolete absent-admin-login expectation)
- server/src/features/auth/README.md
- eslint.config.js

Modified documentation: AUTH technical contracts/backlog/change log/decisions; FND technical
contracts/change log/decisions; delivery backend-track, branch-plan, workstreams, integration-plan,
build-log and this verification matrix. Historical evidence is retained; current amendments are
explicit. No new assumption or FE change.

Review the uncommitted diff against HEAD 7f3849f, including untracked files. Prioritize insert-only
bootstrap/concurrency, CLI secret/error/lifecycle boundaries, customer/admin separation and
rotation rollback. Reuse the exact focused/full commands above only under authorized fixture
conditions. No independent review has been performed by another agent; this is the author's second
pass and a handoff for review. AUTH-003 blocked, AUTH 0/5, no acceptance/completion/commit claim.

## 27. Requested AUTH-003 Full Test Rerun and Cleanup Resolution — 2026-11-02

Scope: user requested TEST for current uncommitted AUTH-003. No implementation, dependency,
migration or frontend source changed. Existing changes and both stashes preserved. DB tests used
only newly created disposable MySQL with synthetic input; no existing application DB or server/.env.

| Check | Exact command/procedure | Observed result |
|---|---|---|
| Full unit | `npm run test > /tmp/press-auth003-rerun-unit-20261102.log 2>&1` outside sandbox | Exit 0; 140 passed, 26 suites, 0 failed/skipped. |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-auth003-rerun-integration-20261102.log 2>&1` outside sandbox | Exit 0; 71 passed, 13 suites, 0 failed/skipped. Includes actual MySQL, CLI, HTTP, bootstrap races, rollback, restart and scope isolation. |
| Lint | `npm run lint > /tmp/press-auth003-rerun-lint-20261102.log 2>&1` | Exit 0. |
| Build | `npm run build > /tmp/press-auth003-rerun-build-20261102.log 2>&1` | Exit 0; Vite 8.3.5, 78 modules. |
| Diff | `git diff --check` | Exit 0; rechecked after recording this evidence. |
| Original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2; original script absent, BLOCKED / NOT RUN. No replacement/waiver. |
| Typecheck | Existing approved JavaScript script surface | No typecheck script; not run. |
| Cleanup | Host `ps -C mysqld -o pid,ppid,user,stat,comm` and Python Path('/tmp').glob('press-fnd002-mysql-*') before/after | Final inventory contains only unrelated system MySQL PID 1719 and zero disposable fixture roots. No unrelated process signaled or DB accessed. |

Before rerun, host inventory showed the four §26 initializer processes had already stopped; this
turn did not stop them and does not attribute how they exited. The four documented directories
remained. Confirmed every old initializer PID absent under /proc, rejected symlinks, then removed
only the exact inactive task-owned roots NF6qMt, wUt0ZN, CISByl and mW63M8. Inventory was empty
before new tests and after successful rerun. No privileged signaling or sudo retry was needed.
This observed result resolves §26's cleanup blocker; its earlier failure evidence remains historical.

AUTH-003 remains blocked solely on the original mandatory documentation validator. AUTH-001/002
statuses unchanged; AUTH remains 0/5. No acceptance boxes promoted, independent review claimed,
commit, push, merge, deployment or later task. §26 retains the source inventory and review handoff;
reviewers should use §27 as the latest full test and cleanup evidence.

## 28. AUTH-003 Independent Review and Checkpoint Authorization — 2026-11-02

A separate reviewer agent, auth003_independent_review, inspected the uncommitted diff and untracked
AUTH-003 source, tests, approved contracts and relevant persistence/runtime dependencies. Verdict:
PASS WITH WARNINGS; no confirmed actionable implementation defects within approved scope.
Checked bootstrap singleton/concurrency and insert-only semantics, secret/password handling,
admin/customer authentication and session isolation, transactional rotation/rollback, Origin/cookies,
and safe DTO/errors. Reviewer ran read-only inspection and git diff --check (pass); no tests,
MySQL connection, server/.env access, file writes or publication. Earlier §26/27 no-independent-review
statements are historical and superseded only by this actual separate review.

Warning W1: high residual deployment risk from absent login abuse controls at admin-routes.js:19
and fixed-cost password verification in services/admins.js:18. This is the explicit AUTH-005
allocation in AUTH-DEC-008, not an AUTH-003 scope defect or full security acceptance. Complete
browser/CSRF integration, reusable cross-feature guards and rate limits remain AUTH-005.
Reviewer did not rerun or independently reproduce the existing §27 unit/integration evidence.
Original missing documentation validator remains a formal completion blocker, not a code defect.

The user explicitly requested commit and push after receiving the review. Planned subject:
`chore(AUTH-003): checkpoint reviewed admin authentication`. Authorizes one preservation checkpoint of the reviewed AUTH-003 source/tests/docs
and approved FND-DEC-010 amendments, then non-force push to origin/work/AUTH-backend. No PR,
merge, deployment, next task, acceptance change or completion claim. AUTH-003 stays blocked,
AUTH remains 0/5. Source/test/dependency content is unchanged since §27; no application test
rerun is claimed for this documentation/Git-only step. Whitespace/staging inventory reviewed
before commit; resulting hash and remote verification reported in chat without follow-up commit.

## 2026-12-21 — AUTH-001 verification closeout

The verified branch is `work/AUTH-backend` at `7e3ca00`, with the AUTH-001 implementation checkpoint `9b86081`. Tests used Node 24.24.0 and disposable MySQL Community Server 8.4.13. The current change is documentation only.

| Check | Command or procedure | Observed result |
|---|---|---|
| Original documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Passed. The missing-validator results in §§22–23 remain historical evidence. |
| Focused identity/session | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/repositories/auth-identities.test.js server/src/features/auth/services/auth-core.test.js server/src/features/auth/services/auth-core.integration.test.js server/src/platform/auth/auth-sessions.test.js` | 13/13 passed. Includes migration discovery, populated upgrade and rerun, uniqueness and scope, rotation rollback, persistence across pool recreation, and session cookie properties. |
| Full regression | `npm run test` and `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` | 140/140 unit and 71/71 integration cases passed with no skips or cancellations. |
| Lint, build and whitespace | `npm run lint`, `npm run build`, `git diff --check`, `git diff --cached --check` | Passed. |
| Fixture cleanup | Check for disposable MySQL processes and datadirs after test exits | No test MySQL processes or disposable datadirs remained. |

AUTH-001 is complete on the backend branch with FND-002/003 accepted for downstream development and A-005 confirmed. The full AC-AUTH-003 feature checkbox stays open for AUTH-005. These results do not establish hosting or live cross-feature integration.

## 2026-12-21 — AUTH-002 verification closeout

Verified `work/AUTH-backend` at `f3f52da` on Node 24.24.0 with disposable MySQL Community Server 8.4.13. The implementation checkpoint is `7f3849f`. The earlier unavailable-validator results in §§24–25 remain historical evidence.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused manifest and customer inputs | `node --test --test-isolation=none server/src/app/foundation-manifests.test.js server/src/features/auth/services/auth-customer-input.test.js server/src/features/auth/repositories/auth-identities.test.js` | 24/24 passed. Covers approved FND runtime loading, customer input validation, and safe identity projection. |
| Focused customer HTTP and core MySQL | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/auth/routes/auth-customer.integration.test.js server/src/features/auth/services/auth-core.integration.test.js` | 5/5 passed. Exercises registration, normalized conflicts, login, own-account projection, restart persistence, logout, customer/admin scope separation, invalid input, store failure and atomic rollback. |
| Full regression | `npm run test` and `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` | 140/140 unit and 71/71 integration cases passed, zero skips or cancellations. |
| Docs and build checks | Original documentation validator, `npm run lint`, `npm run build`, and working-tree and staged whitespace checks | All passed. No typecheck script is available. |
| Fixture cleanup | Inspect disposable MySQL processes and temporary data directories after tests | No test database processes or fixture directories remained. |

This evidence closes the AUTH-002 backend task. The full AC-AUTH-001 feature acceptance still requires client integration evidence. AUTH-003 and AUTH-005 are outside this closeout.

## 2026-12-21 — AUTH-003 verification closeout

Verified `work/AUTH-backend` at `1879e0b`, with implementation checkpoint `7e3ca00` preserved. The closeout changes documentation only. Execution used Node 24.24.0 and disposable MySQL Community Server 8.4.13 on loopback.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused bootstrap and admin API | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/config/admin-bootstrap-config.test.js server/src/features/auth/services/auth-admin-bootstrap.test.js server/src/features/auth/routes/auth-admin.integration.test.js` | 9/9 passed. Covers CLI idempotency, concurrent singleton enforcement, admin/current-session/logout endpoints, absence of public admin registration, expiry and separation from customer sessions. |
| Backend regression | `npm run test` and `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` | 140/140 unit and 71/71 integration cases passed. Zero failures, skips or cancellations. |
| Build and documentation | `npm run lint`, `npm run build`, the original documentation validator, and working-tree and staged whitespace checks | Passed. Previous validator failures remain historical evidence. |
| Fixture cleanup | Check test processes and disposable data directories after exit | No test MySQL process or disposable datadir remained. |

This completes the AUTH-003 backend task. Feature acceptance checkboxes, production/hosting evidence, and the AUTH-005 live security and browser integration gate retain their separate status.

## 2026-12-21 — AUTH local lane merge verification

Scope is the local merge result of `work/AUTH-backend` at `f2e1a97` into `feature/AUTH-integration` at `8c6741d`, with common baseline `4e92f8f`. No new AUTH implementation is included. Six conflicts were limited to delivery and feature documentation. The FE source matches the target parent. Server, bootstrap and dependency files match the backend parent.

| Check | Command or procedure | Observed result |
|---|---|---|
| Client API adapter, routes and component fixtures | Node 24.24.0 with `node --test --test-isolation=none src/features/auth/api/auth-api.test.js src/features/auth/auth-004.component.test.js src/features/auth/manifest.test.js` | 7/7 passed on the combined tree. |
| Full unit | `npm run test` | 147/147 passed. |
| Full isolated integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` with MySQL Community Server 8.4.13 | 71/71 passed, including customer/admin HTTP, bootstrap, session and Foundation regression cases. No skipped or failed tests. |
| Build, documentation and whitespace | `npm run lint`, `npm run build`, the original documentation validator, and working-tree/staged whitespace checks | Passed. |

The local lane merge does not close the full AUTH-005 live browser and security gate. The AUTH-004 password-policy reconciliation/owner acknowledgement documented in the AUTH contract remains for INT. No deployment or merge into main is included.

## 2026-12-21 — AUTH-004 password policy reconciliation

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused AUTH frontend | Node 24.24.0 with `node --test --test-isolation=none src/features/auth/api/password-policy.test.js src/features/auth/api/auth-api.test.js src/features/auth/auth-004.component.test.js src/features/auth/manifest.test.js` | 12/12 passed. Covers the inclusive 15/128 code-point bounds, invalid 14/129 and unpaired surrogates, unmodified valid input across all three forms, generic credential failure, safe account DTOs, and the existing axe check. |
| Prescribed AUTH command | `npm run test -- auth` | Exit 0. The focused run above establishes the individual case count. |
| Chrome fixture smoke | Headless Chrome against Vite and a temporary signed-out HTTP fixture at 375×812, 768×1024, and 1440×900. | Registration and both login screens had no horizontal overflow. At 375px, Enter submitted the registration form, validation focused the password, and the hint and error were associated with the field. No POST occurred for the invalid input. An initial automation attempt did not dispatch the keyboard input text; the corrected rerun passed. |
| Repository checks | `npm run lint`, `npm run build`, original documentation validator, working-tree and staged whitespace checks | Passed. |

The FE verification gate is satisfied against fixtures. Live auth integration, final owner handoff and AUTH-005 remain separate from this correction.

## 2026-12-21 — AUTH-004 policy correction lane merge

Verified the local merge tree of frontend `3c7acc8` into AUTH integration `828a923` on Node 24.24.0. Five conflicts were documentation only. Client source matches the FE parent. Server, bootstrap and dependency files match the integration parent.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused AUTH-004 | `node --test --test-isolation=none` for AUTH password policy, API adapter, component and manifest test files | 12/12 passed, including unchanged Unicode submission and exact allowed bounds. |
| Client/server validation compatibility | Compare the production FE predicate with the backend password validator on the merged tree. Synthetic cases include ASCII, Arabic, supplementary characters, spaces, malformed Unicode and out-of-range lengths. | 529 comparisons matched. Each successful backend validation returned its original input. |
| Full regression | `npm run test`, then `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` with disposable MySQL 8.4.13 | 152/152 unit and 71/71 integration checks passed with no skips, failures or cancellations. |
| Repository gates | Lint, build, original documentation validator and staged/unstaged whitespace checks | Passed. |

This evidence records the AUTH-004 merge. The complete AUTH-005 browser and security gate remains open. Neither main nor CAT integration was changed.


## 2026-12-21 — AUTH-005 local composition verification

Scope is the working tree on `feature/AUTH-integration` based on `a560d1c`. Ten AUTH runtime files were composed from pinned main `6e5cbbf`. The remaining differing AUTH runtime file, the identity repository, contains unrelated customer directory and dashboard projections on main. Its existing integration-branch version was retained. Existing FE, BE and migration files outside the reviewed AUTH security paths were preserved.

| Check | Command or procedure | Observed result |
|---|---|---|
| Full unit suite | Node 24.24.0, `npm run test` | 228 passed, zero failures or skips. Includes the published admission, fixed guard and session cleanup unit tests. |
| Full integration suite | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration`, MySQL 8.4.13 | 84 passed, zero failures or skips. Includes loopback HTTP and disposable MySQL, canonical login admission and Origin behavior, customer/admin session isolation, no denied persistence side effects, credential validation, bootstrap and rotation. |
| Chrome | Built React app through Express with production cookie policy, local HTTPS and disposable MySQL | Customer registration, Account identity, customer-only admin denial, logout, sign-in and expired-session recovery action passed. Admin sign-in, redirect, scoped API session and API logout passed. Both cookies were Secure, HttpOnly, SameSite=Lax, host-only and scoped to `/`. The destination `/admin` rendered empty, with no ADM route in the branch manifest. |
| Isolated job composition | `node --test --test-isolation=none tests/integration/auth/session-cleanup.integration.test.js server/src/jobs/job-runner.test.js` with pinned main runner/ORD files and published tests | 20 passed, zero failures or skips. The scratch fixture also passed real MySQL deletion of expired rows across both scopes, preservation of both active sessions and an idempotent repeat. |
| Published consumer regression | Pinned main server with the published CART core, CAT admin, ORD customer history, and ORD admin integration suites on disposable MySQL | 36 passed, zero failures or skips. Includes horizontal ownership and fixed-role checks. Evidence applies to the isolated main source composition. |
| Build and lint | `npm run lint` and `npm run build` | Exit 0. |
| Local production wiring | `npm run test:production` | 4 passed, zero failures or skips. Foundation smoke uses a fake database. |
| Documentation | Prescribed project documentation validator plus tracked and new-file whitespace review | Passed. |

The first browser harness used HTTP and hit the production HTTPS origin check. The HTTPS retry reached the synthetic expiry step, which rejected a timestamp before creation. A retry with coherent fixture timestamps verified expiry. The scratch MySQL fixture initially omitted required creation/update timestamps and passed after supplying them. The isolated runner check initially failed at test startup and passed with the test isolation override in the authorized local execution environment.

The runner composition and its integration test were run from a separate temporary tree. The integration branch lacks its FND-owned entry points and the ORD job manifest. The published test is retained at `80ab5f6:tests/integration/auth/session-cleanup.integration.test.js`. The protected admin landing destination, full consumer checks on the final integration tree, approved deployment proxy topology, and hosting-specific validation retain open evidence.

## 2026-12-23 — AUTH-005 integration closeout rerun

Scope is the reconciled `feature/AUTH-integration` tree based on `a560d1c`. The FND job registry, runner and CLI match main `6e5cbbf`. The protected ADM landing and the AUTH client use the existing API-AUTH-002 admin session and logout endpoints. ADM-DEC-005 records the authorized landing scope.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused UI and API | `node --test --test-isolation=none src/features/auth/auth-004.component.test.js src/features/auth/api/auth-api.test.js` | 11 passed, including session denial, retry, and sign-out failure recovery. |
| Full unit | `npm run test` with Node 24.24.0 | 242 passed, zero failures or skips. Includes twelve FND runner cases. |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` with MySQL 8.4.13 | 91 passed, zero failures or skips. Includes AUTH admissions, persistence, scope isolation, bootstrap, rotation, Origin enforcement and seven cleanup runner cases. |
| Production wiring | `npm run test:production` | 4 passed, zero failures or skips. Uses fake database for the Foundation wiring smoke. |
| Live browser | Headless Chrome, built app on loopback HTTPS, disposable MySQL | Passed customer registration, Account, login, logout and expiry recovery. Confirmed anonymous and customer denial on `/admin`, valid admin sign-in and landing, 375/768/1440 px widths, expiry recovery, re-login, and UI logout. Both production cookies had Secure, HttpOnly, SameSite=Lax, host-only and root-path attributes. |
| Live cleanup | Disposable MySQL, FND runner and AUTH job from the integration tree | Deleted expired rows across both actor scopes, retained active sessions, and reported zero deletions on an idempotent rerun. |
| Consumer regression | Pinned main server with byte-matched AUTH guards and published CART, CAT, CUS, HOME, ORD, SET and ADM integration suites on disposable MySQL | 63 passed, zero failures or skips. This isolated tree includes the dependent feature implementations. |
| Repository checks | Lint, build, original document validator and whitespace review | Passed. |

The branch runner tests exercise the installed AUTH job. The earlier isolated run above retains the published ORD-specific cases from the unmodified upstream tests. The first sandbox run could not spawn the CLI, and the authorized full rerun passed both CLI cases. Hosted proxy and resource acceptance remain deployment evidence. No external scheduling was activated.


## 2026-12-23 — AUTH local main merge verification

The merged tree combines main `6e5cbbf` and AUTH integration `f0b7d80`. Resolved three conflicts using the existing main versions of `feature-manifests.js`, `start-server.js`, and `identities.js` to preserve nested API mounts, the FND storage context, and CUS/ADM customer projections. There were no changes to main's server runtime JavaScript, dependency manifests or migration SQL.

| Check | Procedure | Observed result |
|---|---|---|
| Full local suites | `npm run test`; `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` | 242 unit and 91 integration passed, zero failures or skips. |
| Local production wiring | `npm run test:production` | 4 passed, zero failures or skips. |
| Real browser and cleanup | Headless Chrome through built Express app over loopback HTTPS; FND cleanup job against disposable MySQL 8.4.13 | Customer registration, Account, login, logout and expiry passed. Admin role denial, signed-in landing, 375/768/1440 px, expiry recovery, re-login and UI logout passed. Both secure cookie scopes passed inspection. Cleanup removed expired sessions, retained active sessions and passed an idempotent repeat. |
| Consumer regression | Published CART, CAT, CUS, HOME, ORD, SET and ADM suites on a temporary export of the merged tree with disposable MySQL | 63 passed, zero failures or skips. |
| Repository gates | Lint, build, prescribed documentation validator and whitespace checks | Passed. |

Hosting, deployment proxy acceptance and job schedule activation retain their separate operational gates.


## CAT-001 — Isolated Catalog Domain Verification — 2026-11-04

**Scope:** CAT-001 / WS-CAT-BE only. Branch work/CAT-backend from 7e3ca00152afc3181a1ae2eaf3beff9f7888b6f1 under user-approved CAT-DEC-002, not an integrated/frozen CAT baseline. CAT-DEC-003 approves exact rounding/precision; A-010 records bounded implementation choices. FND-002/FND-004 accepted for downstream development; their unrun hosting/release checks remain unrun. No AUTH-005 guard or frontend changes are carried into this branch.

| Check | Exact command / evidence | Observed result |
|---|---|---|
| Focused domain/MySQL | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/catalog/services/catalog.test.js server/src/features/catalog/services/catalog-domain.integration.test.js > /tmp/press-cat001-focused.log 2>&1` | 14 passed, 4 suites, 0 failed/skipped; exit 0 |
| Full unit | `npm run test > /tmp/press-cat001-full-unit.log 2>&1` | 148 passed, 28 suites, 0 failed/skipped; exit 0 |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-cat001-full-integration.log 2>&1` | 77 passed, 15 suites, 0 failed/skipped; exit 0 |
| Lint | `npm run lint > /tmp/press-cat001-lint.log 2>&1` | Exit 0 |
| Build | `npm run build > /tmp/press-cat001-build.log 2>&1` | Exit 0 |
| Diff | `git diff --check` | Exit 0 |
| Required original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2, missing script; BLOCKED / NOT RUN. No replacement validator or invented pass. |
| Typecheck | package.json inspection | No typecheck script; approved JavaScript/ESM remains unchanged. |
| Host cleanup | `ps -eo pid,uid,args` and exact /tmp directory inventories after tests | Only unrelated system /usr/sbin/mysqld PID 1714 UID 124; no disposable mysqld or press-fnd002-mysql-* / press-cat001-images-* directory. No system/application DB touched. |

All authoritative tests ran in /home/tarek/projects/Press-Store-CAT-backend. Focused/MySQL and full runners were outside sandbox for actual subprocess/socket execution. Initial focused result was 12/14: two assertions incorrectly expected numeric COUNT instead of FND BIGINT strings; corrected tests and successful rerun retained in this history. A sandbox default isolated-runner wrapper count is not claimed as coverage.

**Meaningful coverage:** migration discovery; empty classification schema then upgrade with retained category/brand data; complete migration rerun; unique names; single main/bounded additional slots; FK references; unique pairs and true boolean availability; 0/100-percent/half-minor/maximum-safe-money cases; strict unknown-field/Unicode validation; real transaction rollback after a later child failure; real file compensation on invalid FK and later malformed image; inactive/soft-deleted availability rejection; referenced classification protection; optimistic concurrent classification edits; post-commit old-file deletion and explicit cleanup-pending behavior.

**Second pass:** re-read CAT-001 and AC-CAT-001/003; reviewed all new source, SQL, tests and tracked documentation for ownership, parameterization, integer precision, rollback, storage limits, safe error boundaries and generated artifacts. No routes/manifests, numeric stock, dependency/environment reading, frontend or other-feature source writes added. New files stay under server/src/features/catalog/**. Existing node_modules is linked for local test execution only; link/build output is ignored and not staged. Original AUTH working checkout and both preserved stashes remain unchanged in scope/status.

**Limits and recovery:** this task is not CAT public/admin API, UI, max-eight curation, full consumer availability transaction contract or security integration. SQL slot uniqueness enforces image upper bounds, while the service transaction enforces mandatory main-image existence. Existing FND file compensation is not a distributed transaction: ambiguous commit acknowledgement/process crashes require explicit file/DB reconciliation without blind retries. A committed classification delete can report server-internal cleanupPending; CAT-003 must handle reconciliation without exposing paths or mistaking it for rollback. Production engine/proxy/hosting/release checks are not claimed.

**Disposition:** CAT-001 implemented and locally verified; formal status blocked solely by unavailable mandatory original documentation validator. CAT 0/6, all three feature acceptance Passed checkboxes remain unchecked. Planned completion subject feat(CAT-001): add catalog domain foundation; completion commit None. No next task, commit, push, merge, deployment or frontend implementation performed.


## CAT-002 — Public Catalog API Verification — 2026-11-04

**Authorization/baseline:** User-approved CAT-002-only early start (CAT-DEC-004) on work/CAT-backend at published CAT-001 checkpoint 2c6bb4fb5f18ab8cb278a7510b93a5f3641da829. CAT-001 remains formally blocked. FND DB/HTTP/storage interfaces are unchanged. CAT-DEC-005 transparently records the final-price interpretation and actual user-directed continuation, without attributing an explicit price-option choice to the user or to the PRD. A-011 records bounded presentation choices. No full CAT contract freeze/FE acknowledgement/consumer integration claimed.

| Check | Exact command / procedure | Observed result |
|---|---|---|
| Focused HTTP/MySQL/unit | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/catalog/services/public-input.test.js server/src/features/catalog/routes/catalog-public.integration.test.js > /tmp/press-cat002-focused-final.log 2>&1` | Exit 0; 13 passed, 4 suites, 0 failed/skipped |
| Full unit | `npm run test > /tmp/press-cat002-full-unit.log 2>&1` | Exit 0; 153 passed, 30 suites, 0 failed/skipped |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-cat002-full-integration.log 2>&1` | Exit 0; 85 passed, 17 suites, 0 failed/skipped |
| Lint | `npm run lint > /tmp/press-cat002-lint.log 2>&1` | Exit 0 |
| Build | `npm run build > /tmp/press-cat002-build.log 2>&1` | Exit 0 |
| Diff | `git diff --check` | Exit 0 |
| Required original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2, original script absent; BLOCKED / NOT RUN. No substitute or acceptance waiver. |
| Typecheck | package.json | No typecheck script; project remains JavaScript/ESM. |
| Host cleanup | Read-only `ps -eo pid,ppid,uid,args` plus exact /tmp fixture-directory inventories | Only unrelated /usr/sbin/mysqld PID 1714 UID 124. No CAT test runner or press-fnd002-mysql-* / press-cat001-images-* directory remains. No system service or existing application DB touched. |

**Coverage:** Actual loopback HTTP and new disposable MySQL schema/fixtures. Runtime discovery of all three mounts with lifecycle-owned DB; anonymous reads; safe DTOs and no cookies; default/bounded pagination and deterministic empty/out-of-range results; every supported filter and their conjunction; same-active-pair color/size logic; inactive variants/deleted products excluded appropriately; ordered full gallery; paginated categories/brands; canonical 422/404/500 errors and request IDs; unknown/repeated/nested/unsafe query rejection before DB work; quoted SQL payload treated as a literal; exact inclusive final-price filters matching integer price calculations at half-minor, 100% discount, zero final price and maximum safe base price; nonempty product page performs three domain queries (count/page/batched variants), verified by injected query counting. EXPLAIN shows the existing category-price index eligible; this is not a production-scale discounted-filter benchmark or a claim that computed-price filters use an index.

**Initial test-harness failure and recovery:** The first focused run incorrectly passed a before-hook context to startTestApp, whose helper requires t.after; setup failed with TypeError and cancelled the six dependent tests while leaving the owned HTTP runner alive. Before retry, host PID/UID/command inspection verified the exact owned node test process (117137, UID 1000), no disposable MySQL process/root remained, and SIGTERM stopped only that process. Fixed the CAT-owned suite by explicitly capturing its HTTP cleanup and running it in suite teardown before DB/fixture cleanup. The successful final focused run uses a separate fresh logfile; the original intermediate log contains termination output and is not authoritative successful evidence. No helper/source outside CAT was modified, no force kill/sudo used.

**Second pass/scope:** Re-read CAT-002 requirements and linked AC-CAT-002 API/AC-CAT-003 security boundaries; reviewed complete new production source and tests plus documentation. New source is only server/src/features/catalog/{manifest.js,repositories/public-catalog.js,routes/public-routes.js,services/public-catalog.js,services/public-input.js} plus CAT-owned tests. Parameterization, precise IDs/money, safe projections/errors, page/query bounds and storage URL validation were inspected. No admin mutation, auth/session modification, new migration/dependency, shared config change, server/.env read, frontend write, source from another feature, or application database operation. Original AUTH checkout/stashes remain outside this change. Ignored build output/node_modules link are not source changes.

**Remaining gates:** Mandatory original docs validator missing; CAT-001 and CAT-002 formal completion blocked, CAT still 0/6. CAT-DEC-005 interpretation is visible for owner review before freeze; no explicit option approval is invented. Actual FE/browser/consumer/admin integration, production isolation/concurrent snapshot proof, discounted-filter load performance and hosting/release checks remain unrun. No feature AC checkbox is marked passed. Planned subject feat(CAT-002): add public catalog read APIs; completion commit None. No commit/push/merge/deploy, CAT-003 or frontend task started.


## CAT-003 — Protected Admin Catalog Verification — 2026-11-04

**Authorization:** CAT-003 only, including the explicit preflight-approved early start, unchanged AUTH guard transfer, bounded FND storage configuration/context, one parser dependency and additive coordination migration. Canonical CAT-DEC-006/FND-DEC-011, CAT contracts §16 and A-012 record the final boundaries. Branch work/CAT-backend still at published CAT-001 checkpoint 2c6bb4fb5f18ab8cb278a7510b93a5f3641da829; pre-existing uncommitted CAT-002 work is preserved. No completion/validator waiver, frontend or next task authorization.

| Check | Exact command / procedure | Observed result |
|---|---|---|
| Focused CAT/admin/AUTH/FND | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/catalog/services/admin-catalog.test.js server/src/features/catalog/routes/catalog-admin.integration.test.js server/src/platform/auth/auth-guards.test.js server/src/config/catalog-storage-config.test.js > /tmp/press-cat003-focused-final.log 2>&1` | Exit 0; 18 passed, 4 suites, 0 failed/skipped |
| Full unit | `npm run test > /tmp/press-cat003-full-unit.log 2>&1` | Exit 0; 161 passed, 33 suites, 0 failed/skipped |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-cat003-full-integration.log 2>&1` | Exit 0; 95 passed, 18 suites, 0 failed/skipped |
| Lint | `npm run lint > /tmp/press-cat003-lint.log 2>&1` | Exit 0 |
| Build | `npm run build > /tmp/press-cat003-build.log 2>&1` | Exit 0 |
| Diff | `git diff --check` | Exit 0 |
| Runtime dependency audit | `npm audit --omit=dev --json > /tmp/press-cat003-runtime-audit.json` | Exit 0; 0 total reported runtime vulnerabilities. This is registry evidence, not a guarantee of complete security. |
| Required original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2, original script missing; BLOCKED / NOT RUN. No substitute or invented pass. |
| Typecheck | package.json inspection | No typecheck script; remains approved JavaScript/ESM. |
| Host cleanup | Read-only process and exact /tmp directory inventories after suites | Only unrelated system /usr/sbin/mysqld PID 1718 UID 124. No press-fnd002-mysql-*, press-cat003-images-* or press-cat001-images-* fixture directory; no disposable mysqld remains. System service untouched. |
| Preservation / dependency scope | Original AUTH package diff and stash list; compare old/new lockfile package maps | AUTH package/lock unchanged, both original stashes preserved. All existing lockfile package entries unchanged; only busboy and streamsearch added. CAT has its own node_modules install. |
| AUTH transfer | SHA-256 source/copy comparisons | guards.js both 3348541025e194543f5566051d59bef3dcfa40e9b6a877143206b6a36b1b4ee6; auth-guards.test.js both 87de4015bbea568ac8c975f3ede0d616a391d5e725b75c7e7f9a216106518869. Original AUTH source untouched. |

**Observed coverage:** Actual startServer/runtime composition with explicitly injected temporary storage root and the same lifecycle DB. New disposable MySQL only: upgrade from prior migrations to cat_004 and full rerun. Anonymous/expired 401; customer-only 403; valid admin precedence with both cookies; duplicate admin cookies fail closed; production Origin uses configured HTTPS origin despite different request/forwarded host, rejects cross-site fetch metadata. No admin response issues/clears cookies; cache no-store. Safe DTOs include required list brand/category names, current prices and active variants; no hashes/tokens/internal paths in JSON/logs.

CRUD evidence covers category/brand creation/read/rename/delete, category image replacement and deletion of obsolete files after commit, unique-name constraint handling, stale versions and referenced classifications. Product evidence covers complete create/read/list/update/delete, four images including exactly 5 MiB input accepted through real FND decode/normalization; fifth image, oversize input, malformed multipart, fake bytes, wrong media, unknown actor fields, duplicate pairs and invalid FKs rejected with safe statuses. Failed product image/FK update rolls back image records and retains original files while compensating new files. Existing image IDs can be retained/reordered only for the same product; arbitrary unknown image IDs fail. Removed/readded pairs preserve variantId; concurrent edits using one version yield one 200 and one 409. Soft deletion preserves product/variant/image history and files while public/admin active reads hide the resource and class FKs remain protected.

Curation evidence creates seven flagged products, concurrently attempts two more, observes one success and one CURATION_LIMIT_EXCEEDED with exactly eight active rows for each flag, one new product/file total and no partial loser state. The same limit rejects a ninth flag on update; existing flagged product may keep flags at eight through CMD-CAT-001 setFlags. Unit tests additionally verify new-file compensation on rejected commit, no old-file deletion before commit, unused upload rejection and post-commit cleanup failure returning a boolean while retaining committed new files even if diagnostics fail. Full runtime origin/expiry test uses synthetic fixture sessions only.

**Problems resolved:** Initial focused run was 17/18: expiry fixture attempted setting expires_at before created_at and correctly hit the session CHECK. Corrected only fixture created_at/last_seen_at/expiry ordering; no auth policy/schema change. Source review of busboy's limit events identified inclusive boundaries: partsLimit fires when its configured count is reached and fileSize limit fires at equality. Parser thresholds now permit the approved four files and inclusive 5 MiB while rejecting extra parts/files/bytes. The final authoritative focused run includes these boundary cases; prior logs preserve the initial failure history. No rule disabled.

**Second pass:** Re-read CAT-003/AC-CAT-001/003 and ownership boundaries. Reviewed all new source/tests, package/lock delta, additive SQL, changed runtime/config tests and canonical docs for parameterization, actor derivation, exact money, version/curation lock order, history preservation, image ownership/compensation, bounds, safe errors, debug artifacts and scope drift. No existing SQL migration modified, only the discovery regression expectation extended for cat_004. No code outside approved CAT paths, two transferred AUTH files, bounded FND runtime/config/test paths and parser manifests; no frontend implementation. All tests used new fixture databases and temporary upload directories, never server/.env or an existing application DB. This is implementation self-verification, not a claimed independent review.

**Limits / remaining acceptance:** Original docs validator remains missing; CAT-001/002/003 are formally blocked and CAT 0/6. Actual FE/browser/consumer integration/normal frozen baseline, hosting request/decode-memory budgets, production proxy/isolation/load verification and full CAT-006/AUTH security acceptance remain open. Only the AUTH guard is transferred; root AUTH-005 abuse controls remain separate. Admin detail retains historical inactive variants and its long-lived history-size/load behavior is not a production benchmark. Filesystem/MySQL are not a distributed crash-atomic transaction: cleanupPending requires explicit inventory/reconciliation after old-file deletion failure, and lost commit acknowledgement/crash recovery has no blind retry or automatic cleanup job. Existing full graph install still reported six moderate advisories; only the runtime-only audit is zero and no automatic fix/upgrade was applied.

**Disposition / review handoff:** Local code verified, formal CAT-003 completion blocked by original docs validation. Planned subject feat(CAT-003): add protected admin catalog management; completion commit None. Review server/src/features/catalog admin repository/service/routes/parser/migration/manifest and approved FND/AUTH seams against CAT contracts §16 and this evidence. CAT-002 and CAT-003 remain uncommitted together; distinguish CAT-002 public files/evidence from this task when reviewing/publishing. No commit/push/PR/merge/deploy or next task performed.


## CAT-002/CAT-003 — User-Accepted Task Closeout — 2026-11-04

CAT-DEC-007 records explicit user acceptance for task tracking, after implementation/testing and the unresolved original validator were explained. Only CAT-002 and CAT-003 are done by acceptance. CAT-001 remains blocked; CAT count 2/6, BE 2/3. Historical blocked statements/tests/failures remain preserved, superseded only for current statuses. Feature stays in-progress, no merge-ready/release/security acceptance claim.

Source evidence remains the CAT-002/CAT-003 appendices: latest unit 161/161, integration 95/95, lint/build/diff passed. No new tests/lint/build were run for documentation-only closeout. Both implementations are local/uncommitted; completion commit None. User acceptance overrides task-accounting gates only, not requirements or mandatory feature acceptance. Original docs validator remains BLOCKED / NOT RUN; its original command still cannot execute because the prescribed script is missing. Manual consistency/diff checks are not a substitute validator. Existing three feature Passed boxes remain unchecked; all FE/INT/owner/proxy/hosting/recovery/source-publication gates stay visible.

Bounded closeout checks: task rows CAT-002/003 done by acceptance; CAT-001 blocked; overall 2/6. Source/test/package hashes checked unchanged across this documentation edit. Git diff whitespace check pass. No source/DB/env/frontend change, new task, commit/push/merge/deploy or independent review performed.


## 2026-11-04 — Current checkpoint publication disposition

CAT-DEC-008 authorizes separate CAT-002/CAT-003 checkpoint commits and non-force push. CAT-002 checkpoint is 43ebb117945afe60babd86c12a55cd4091ea1514. CAT-003 planned subject is chore(CAT-003): checkpoint verified admin catalog management; resulting hash/push confirmation are reported from Git after execution, not invented in this record. Earlier local/uncommitted/no-authorization entries remain historical and are superseded for this publication only. Task accounting remains CAT-002/003 accepted done (2/6, BE 2/3); CAT-001 blocked. Original docs validation BLOCKED / NOT RUN; feature remains in-progress, all three Passed boxes unchecked. No new code tests run for publication, no PR/merge/deploy/next task.

## 2026-12-21 — CAT-001 verification closeout

Verified `work/CAT-backend` at `a6603ca` with Node 24.24.0 and a temporary MySQL Community Server 8.4.13 executable. The test harness created private datadirs and used loopback connections. The original implementation checkpoint is `2c6bb4f`. The closeout changes documentation only.

| Check | Command | Observed result |
|---|---|---|
| Original documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | PASS. The historical unavailable-validator record is preserved. |
| Focused domain and MySQL | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/catalog/services/catalog.test.js server/src/features/catalog/services/catalog-domain.integration.test.js` | 14/14 passed across 4 suites. Includes migration discovery, schema upgrade and rerun, images, exact money, variant availability, transaction rollback, file compensation and guarded classification deletion. |
| Full unit | `npm run test` | 161/161 passed across 33 suites. The initial sandbox run denied a Foundation test's nested npm spawn with EPERM. The rerun outside the sandbox passed without changes to the runner or tests. |
| Full integration | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` | 95/95 passed across 18 suites, including the public and admin catalog API checks. |
| Lint/build and diff | `npm run lint`, `npm run build`, `git diff --check`, `git diff --cached --check` | Passed. |
| Test cleanup | Check for MySQL test processes, disposable datadirs and temporary catalog storage after the suites exit. | No test MySQL processes, disposable datadirs or catalog storage directories remained. |

All listed suites had zero skips, failures and cancellations in the passing runs. This evidence covers the backend branch. Integration history reconciliation, browser-to-API auth and storage checks, consumer scenarios and hosting verification remain open.

## 2026-12-21 — CAT migration compatibility follow-up

| Check | Command or procedure | Observed result |
|---|---|---|
| Backend integration | Node 24.24.0, `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` on `work/CAT-backend` | 95/95 passed on the four-migration baseline with MySQL 8.4.13. |
| CAT integration snapshot | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/catalog/services/catalog-domain.integration.test.js server/src/features/catalog/routes/catalog-public.integration.test.js server/src/features/catalog/routes/catalog-admin.integration.test.js` with the six preserved files on the newer CAT baseline | 24/24 passed, with zero skips or cancellations. Verified the unchanged fifth migration initializes the revision, rejects zero and preserves a changed revision across reruns. |
| Lint, build, documentation and whitespace | `npm run lint`, `npm run build`, original docs validator, `git diff --check` and staged equivalent on `work/CAT-backend` | Passed. Only backend tests and the associated delivery records changed. |

## 2026-12-23 — CAT integration lane composition

Merged local main `d0f456c`, backend `d5f3934` and frontend `8a7b6a6` on `feature/CAT-integration`. Resolved CAT server conflicts using main's curation revision, checkout reads and image transaction handling. All five CAT migrations including `cat_005` remain. Node 24 lint and build passed. Full suite `npm run test` passed 290/290, and `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` passed 115/115 on disposable MySQL 8.4.13. The initial integration run had two failures due to missing build assets; the recorded passing rerun followed the build. CAT-006 live consumer and browser acceptance remains in progress.

## 2026-12-23 — CAT-006 cross-feature review started

On merged integration commit `04deb9c`, published CART, ORD checkout, HOME and CAT admin regression suites were run in an isolated export of the merged source with disposable MySQL 8.4.13. All 40 tests passed with zero skips or failures. The owner documentation on the integration branch does not yet specify the complete implemented `readVariants` and `readVariantsForCheckout` consumer interfaces. Published `80ab5f6` documents the CART-001 snapshot read. The checkout locking read is used by the CART checkout service and has separate consistency behavior. Freezing the shared CAT contract and recording consumer acknowledgement remain open. Live browser-to-API acceptance remains open.


## 2026-12-23 — CAT-006 closeout

| Check | Procedure | Observed result |
|---|---|---|
| Full combined suite | `npm run test`; `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` on MySQL 8.4.13 | 290 unit and 115 integration checks passed with no skips or failures. |
| Consumer and security | Published CART core, ORD order creation, HOME and CAT admin suites on an isolated export of the combined source with disposable MySQL | 40 tests passed with no skips or failures, including availability and price revalidation, session scope, image handling and curation coordination. |
| Real browser | Headless Chrome against the built app and live API on loopback HTTPS with a synthetic disposable MySQL catalog | Product list and detail, exclusion of an unavailable color, 375/768/1440 px layouts, anonymous admin denial, admin login and access, and expired-session private data removal passed. |
| Client behavior and accessibility | Catalog component and axe checks in the full unit suite | Filter, paging, product selection, cart-action states and admin form/access states passed against contract fixtures. |
| Repository gates | `npm run lint`, `npm run build`, original documentation validator and diff whitespace review | Passed. |

CAT-DEC-017 records the delegated CAT/CART/ORD owner acknowledgement. The initial lane-composition
integration run encountered two missing-build-asset errors and passed after a build, as recorded
above. Hosted proxy, backup and deployment acceptance remain separate.


## 2026-12-23 — CAT local main merge verification

Merged local main `d0f456c` with CAT integration `d57a3c7`. Main's lockfile was retained
because the incoming branch removed platform libc metadata. Dependency manifests, all
migration SQL and existing production server code remain byte-identical to the main parent.

| Check | Procedure | Observed result |
|---|---|---|
| Unit and integration | `npm run test`; `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` on MySQL 8.4.13 | 290 unit and 115 integration passed, zero failures or skips. |
| Production smoke | `npm run test:production` | 4 passed, zero failures or skips; Foundation uses a fake database. |
| Live browser | Headless Chrome, built merged app over loopback HTTPS and disposable MySQL | Public list/detail, available variant filtering, three viewport widths, admin access and expired-session private-data removal passed. |
| Repository | `npm run lint`, `npm run build`, original docs validator and whitespace checks | Passed. |

Filter and form interactions remain covered by the fixture-backed component suite. Hosting,
deployment and backup acceptance remain separate.


## SET-001 — Singleton Settings Backend Verification — 2026-11-04

**Authorization:** SET-DEC-002/003 approve SET-001-only early development on work/SET-backend from published a6603ca5f2b5eb54b75e530906cee42821ec371e, provisioning/mobile/social policy and bounded FND/CAT composition changes (FND-DEC-012/CAT-DEC-009). A-004 confirmed; A-013 records transport/storage bounds. No frozen integration baseline, dependency/validator waiver, frontend, next task or publication implied.

| Check | Exact command / procedure | Observed result |
|---|---|---|
| Focused SET + FND manifests | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/settings/services/settings.test.js server/src/features/settings/routes/settings.integration.test.js server/src/app/foundation-manifests.test.js > /tmp/press-set001-focused-final.log 2>&1` | Exit 0; 37 passed, 6 suites, 0 failed/cancelled/skipped |
| Full unit | `npm run test > /tmp/press-set001-full-unit.log 2>&1` | Exit 0; 169 passed, 35 suites, 0 failed/cancelled/skipped |
| Full integration final | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-set001-full-integration-final.log 2>&1` | Exit 0; 104 passed, 20 suites, 0 failed/cancelled/skipped |
| Lint | `npm run lint > /tmp/press-set001-lint.log 2>&1` | Exit 0 |
| Build | `npm run build > /tmp/press-set001-build.log 2>&1` | Exit 0 |
| Diff | `git diff --check` | Exit 0 |
| Required original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2; prescribed script missing, BLOCKED / NOT RUN. No substitute installed or acceptance requirement changed. |
| Typecheck | package.json inspection | No typecheck script; existing JavaScript/ESM unchanged. |
| Host cleanup/preservation | Read-only process and exact /tmp fixture inventories, CAT git status and stash list | Only unrelated /usr/sbin/mysqld PID 1718 UID 124; no press-fnd002-mysql-* / press-cat003-images-* / press-cat001-images-* directories. CAT worktree remains clean; both original stashes preserved. System MySQL untouched. |

All commands ran in /home/tarek/projects/Press-Store-SET-backend. Integration/subprocess suites ran outside sandbox against newly created disposable MySQL only, never an existing application database. No server/.env read, dependencies/lockfile changed, frontend implementation, Git commit/push/merge/deploy. Existing CAT node_modules is linked for test/build reuse; generated output is ignored.

**Observed coverage:** Feature migration discovery, upgrade after existing AUTH/CAT schema/session data, rerun; MySQL singleton PK/CHECK/version enforcement. Missing public/admin state 503 without auto-seeding, nonzero PUT cannot provision missing record. Two concurrent version-0 PUTs yield one 200/one 409 and one row; two same-version updates yield one 200/one 409 with exactly one version increment. Four strict canonical phones; Wallet EG/InstaPay independently accept distinct/equal values. Optional social clearing and approved HTTPS hosts; invalid protocol/host/credentials/port/unknown fields/versions/phones rejected without changing prior configuration.

Public SQL/DTO contact/social only, internal contact excludes social/payment/version and internal payment returns exactly one chosen number. Cash avoids settings DB reads; selected unavailable destination fails without falling back to another value. Synthetic repository extras/corrupted persisted social data do not escape projections. Actual HTTP responses/log capture exclude payment numbers, session tokens and credentials. FND safe errors do not echo supplied values/SQL/driver messages.

SET admin requires valid scoped session; absent/expired 401 and customer-only 403. Actual CAT resources remain guarded. Session-query counting shows SET requests authenticate once through their own mount rather than traversing CAT. No cookie issuance/clear by settings. Origin/JSON/unknown-query rejection precedes mutation; production accepts only configured HTTPS Origin despite different request Host/forwarded host. Full-field settings remain unchanged after injected failure following an actual SQL UPDATE, confirming transaction rollback; error remains canonical safe 500. Settings and existing admin session survive actual server/pool recreation.

**Failure history / resolution:** Initial full integration command `/tmp/press-set001-full-integration.log` exited 1: 94 passed, 10 cancelled by the CAT admin suite's failed setup, no skipped cases. Its fixture excluded cat_004 but included newer SET migration; adding cat_004 afterwards correctly triggered MIGRATION_OUT_OF_ORDER before upgrade. Changed only that test's initial migration list to the ordered prefix before cat_004, then reran all integration tests on entirely new disposable fixtures. Did not weaken FND validation, edit an existing SQL migration/history, retry/repair a deployed DB or silently skip CAT tests. Source review additionally rejected trailing-whitespace mount paths and added production Origin coverage; final focused/full results above are authoritative.

**Second pass:** Re-read SET-001 and AC-SET-001/002 backend boundaries; reviewed new SQL, input/repository/service/routes/manifest/tests and narrow FND/CAT diff. Verified parameterized closed-identifier SQL, numeric version CAS/provisioning races, safe projection construction, host/key allowlist, actor/Origin boundaries and no payload logging. Multi-segment manifests still reject duplicate/reserved/traversal/encoded/parameter/trailing paths before attaching/factories; existing parent-prefix composition remains ordinary fall-through. Source ownership is server/src/features/settings/** plus approved FND manifest-loader/test and CAT router/fixture changes; owner docs/assumptions/delivery records updated. No unrelated source or frontend modifications. No independent review is claimed.

**Disposition / handoff:** SET-001 implemented/tested, formal status blocked on original mandatory docs validator; SET remains 0/3, both feature Passed boxes unchecked. Planned subject feat(SET-001): add store settings contracts; commit None. Source is local on work/SET-backend, original checkouts preserved. Full footer/form/browser/ORD/CUS integration, normal frozen baseline/owner acknowledgement, production hosting/engine/migration/recovery/security acceptance remain separate/unrun. Existing FND global migration ordering was retained; future deployment migration strategy changes need independent approval. No SET-002/SET-003 or next backend task started. Review SET contracts §14, SET-DEC-002/003 and approved FND/CAT seams against this evidence; no publish/merge/deploy authorization inferred.


## SET-001 — User-Accepted Backend Task Closeout — 2026-11-06

SET-DEC-004 records explicit user-requested closeout after the code/evidence and missing mandatory validator were explained. SET-001 done by acceptance for task tracking; backend 1/1, feature 1/3. Prior actual evidence remains 169/169 unit, 104/104 isolated integration and lint/build/diff pass, with initial fixture-order failure and correction preserved. No new code test/lint/build run for this docs-only update.

Bounded closeout checks: source/test/package hashes unchanged; SET-001 row done, SET-002/003 rows not-started; count 1/3, two feature Passed boxes unchecked, feature in-progress. Git diff whitespace check pass. This is manual consistency verification, not a substitute for the prescribed docs validator. Original validator command still exits 2 because the script is missing: BLOCKED / NOT RUN. No requirement, full privacy/FE/browser/consumer/integration/hosting/recovery/security/merge/release gate marked passed or waived.

All SET implementation and approved shared changes remain local/uncommitted; completion commit None. CAT/AUTH worktrees and stashes unchanged in scope. No source/DB/env/frontend work, independent review, commit/push/merge/deploy or next task performed. Earlier blocked statements are historical and superseded only for SET-001 task tracking.


## 2026-11-06 — User-authorized SET-001 checkpoint publication

The user explicitly requested uploading SET and HOME to GitHub. SET-DEC-005 authorizes one preservation checkpoint for SET-001 and non-force push of work/SET-backend to origin, separately from the other worktree. Planned subject: `chore(SET-001): checkpoint verified store settings APIs`. SET-001 remains done by user acceptance SET-DEC-004, feature 1/3, BE 1/1 accepted. Original required docs validation remains BLOCKED / NOT RUN; all full feature/FE/INT/hosting/recovery/security/merge gates and unchecked acceptance boxes remain unchanged.

Existing observed verification: 169 unit / 104 isolated integration, lint/build/diff passed, no failed/cancelled/skipped tests. No new code checks claimed during this docs/Git-only publication. Include only this task's source/tests/approved shared-owner amendments/docs. Preserve original CAT/AUTH and the other feature's work; no frontend, DB/env access, PR/merge/deployment or next task. The resulting checkpoint hash and observed push result are reported after execution rather than invented in a self-referencing follow-up commit. Earlier local/uncommitted/no-publication statements remain historical, superseded only for this authorized publication.

## 2026-12-23 — SET-001 integration preparation and FE handoff

Baseline is local main `1e1f9d3`. Six existing SET runtime/migration files match published
checkpoint `0ac8db7` byte-for-byte. The SET unit test matches `0ac8db7`; the restored
integration test matches `80ab5f6` and preserves ordered upgrade/rerun assertions. The
user approved the frontend handoff under SET-DEC-006. Both SET feature acceptance boxes
remain open for SET-002/003.

| Check | Procedure | Observed result |
|---|---|---|
| Focused SET | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1 server/src/features/settings/services/settings.test.js server/src/features/settings/routes/settings.integration.test.js` | 15 passed, zero failures, cancellations or skips on disposable MySQL 8.4.13. |
| Unit | `npm run test` with Node 24.24.0 | 296 passed, zero failures, cancellations or skips. |
| Integration | Enumerate the same `*.integration.test.js` paths as the runner and execute `node --test --test-concurrency=1` with disposable MySQL enabled | 124 passed, zero failures, cancellations or skips. |
| Production wiring | `npm run test:production` | 4 passed; Foundation smoke uses a fake database. |
| Repository | `npm run lint`, `npm run build`, original project docs validator and whitespace review | Passed. |

The first `npm run test:integration` run reported 75 passes, seven failures and 42
cancellations because several disposable MySQL initializations failed while suites ran
concurrently. The test output did not expose a specific initialization cause. The same
integration files passed in the serial rerun above. Earlier SET-001 missing-validator
evidence remains unchanged and the current validator pass applies to this baseline only.


## 2026-12-25 — SET-002 frontend verification

| Check | Procedure | Observed result |
|---|---|---|
| Form and accessibility | `node --test --test-isolation=none src/features/settings/settings.component.test.js` | Five fixture cases passed covering validation and versioned saves, explicit first save, conflict recovery, access loss and axe markup. JSDOM axe excludes color contrast. |
| Full unit suite | `npm run test` | 301 passed, zero failures or skips. Includes the five SET-002 tests. |
| Browser | Headless Chrome, built app with a loopback contract fixture | Discovered `/admin/settings`, rendered all eight fields without horizontal overflow at 375/768/1440 px, sent a versioned PUT and removed private form values after a 401. |
| Repository | `npm run lint`, `npm run build`, original project docs validator and diff whitespace review | Passed. |

The first component run needed label queries that account for required markers. The first
Chrome run attached to an extension background target. The reruns passed after correcting
the test queries and selecting a page target. SET-003 retains live API and consumer acceptance.

## 2026-12-25 — SET-002 local lane merge verification

Merged `work/SET-frontend` at `2572cb0` into `feature/SET-integration`, merge commit
`b1dee8f`. The post-merge tree passed 301 unit tests, lint, build, the original docs
validator and whitespace review. The complete set of 124 integration cases also
passed with zero failures or skips using disposable MySQL and serial file execution.
Chrome exercised the built admin route through the production adapter against the contract fixture at 375, 768 and 1440 px, including
versioned save and removal of the form on a 401. Live SET-003 evidence is tracked
separately below.

## 2026-12-25 — SET-003 live verification

The built app ran on loopback HTTPS with a disposable MySQL 8.4.13 database. Chrome
verified unsigned admin recovery, sign-in, explicit version-zero setup, successful
save and persisted values after reload. The anonymous public contact response had
exactly the four documented fields. The storefront footer did not render the saved
store name or WhatsApp link, even though the projection was available. AC-SET-002
remains open.

Published ORD quote, order creation, and admin order integration tests from `80ab5f6`
were run against a temporary export of the merged tree with disposable MySQL.
All 16 passed, including selected payment destination, pickup contact and WhatsApp
behavior. These results leave the storefront footer check as the outstanding observed
SET-003 gate.

### Approved live footer resolution

SET-DEC-007 and UI-DEC-008 authorize the limited CustomerShell integration. Chrome on
the built application, loopback HTTPS and disposable MySQL 8.4.13 verified the fallback
for unprovisioned settings, admin setup and persistence, the public response shape,
the configured telephone/WhatsApp/Instagram links, and their update after an optional
social link was removed. Neither configured payment number appeared in the storefront.

The first live attempt received a 500 from the public contact endpoint during concurrent
catalog reads. Diagnostic logging in the temporary runner identified `DB_UNAVAILABLE`
while acquiring a connection from the two-connection fixture pool. The rerun used the same
pool and recovered a transient read failure through the existing bounded FND retry.
A focused shell test verifies this retry, removal of stale links after a 503, and precedence
of an explicit contact projection. The temporary diagnostic is outside tracked source.


### SET-003 completion checks

| Check | Procedure | Observed result |
|---|---|---|
| Full unit | `npm run test` with Node 24.24.0 | 302 passed, zero failures or skips. Includes the new footer regression and the SET-002 accessibility/form cases. |
| Full integration | All 17 integration files, `node --test --test-concurrency=1`, disposable MySQL 8.4.13 | 124 passed, zero failures or skips. Includes SET’s migration, permissions, privacy and concurrency coverage. |
| Repository | Lint, build, original docs validator and Git whitespace checks | Passed. |

The live browser and 16 published ORD consumer checks above complete the local acceptance
gate. The ORD checks used the same production server code as the final integration tree.


## 2026-12-25 — SET main merge verification

The merged main tree combines `1e1f9d3` and SET integration `146b708`.
Existing production server code, dependency manifests and migration SQL were preserved.

| Check | Procedure | Observed result |
|---|---|---|
| Unit | `npm run test` | 302 passed with zero failures or skips. |
| Integration | All 17 integration files using `node --test --test-concurrency=1` on disposable MySQL 8.4.13 | 124 passed with zero failures or skips, including the Foundation production wiring smoke. |
| Live browser | Headless Chrome, built merged app and real API on loopback HTTPS and disposable MySQL | Passed fallback footer, admin provisioning and persisted reload, public projection privacy, live phone/WhatsApp/social links, and optional social removal. The bounded read retry recovered a transient connection acquisition failure in the test pool. |
| Repository | Lint, build, prescribed docs validator and whitespace checks | Passed. |

Hosted deployment and data migration acceptance remain separate.

## HOME-001 — Homepage Content and Atomic CAT Curation Verification — 2026-11-06

**Scope/authorization:** HOME-001 only, early CAT-derived baseline a6603ca5f2b5eb54b75e530906cee42821ec371e on work/HOME-backend. User explicitly approved HOME-DEC-002: reuse four already approved FND/CAT composition files from SET, extend CAT-owned bounded read/atomic list/revision commands with additive migration, 1–3 active hero rule, nullable disabled/absent banners including banner1 and internal product/filter CTA policy. CAT-DEC-011 owns CAT changes, FND-DEC-012/CAT-DEC-009 remain the reused source seams. A-014 records transport/order bounds. SET source/migration is not imported; original CAT/SET/AUTH work remains separate and untouched. Full tests below cover all source present in this approved HOME branch, not an unperformed merged SET integration.

| Check | Exact command / procedure | Observed result |
|---|---|---|
| Focused HOME/MySQL | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-isolation=none server/src/features/homepage/services/homepage.test.js server/src/features/homepage/routes/homepage.integration.test.js > /tmp/press-home001-focused-final.log 2>&1` | Exit 0; 15 passed, 2 suites, 0 failed/cancelled/skipped |
| Full unit final | `npm run test > /tmp/press-home001-full-unit-final.log 2>&1` | Exit 0; 168 passed, 35 suites, 0 failed/cancelled/skipped |
| Full integration final | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration > /tmp/press-home001-full-integration-final.log 2>&1` | Exit 0; 105 passed, 19 suites, 0 failed/cancelled/skipped |
| Lint | `npm run lint > /tmp/press-home001-lint.log 2>&1` | Exit 0 |
| Build | `npm run build > /tmp/press-home001-build.log 2>&1` | Exit 0 |
| Diff | `git diff --check` | Exit 0 |
| Required original docs validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Exit 2; original script missing, BLOCKED / NOT RUN. No replacement or invented pass. |
| Typecheck | package.json | No typecheck script; project stays JavaScript/ESM. |
| Host cleanup | Read-only ps and exact /tmp fixture inventories after final runs | Only unrelated /usr/sbin/mysqld PID 1713 UID 124. No press-fnd002-mysql-* / press-home001-images-* / press-cat003-images-* / press-cat001-images-* roots remain. System service untouched. |
| Preservation / source transfer | CAT/SET status, stash list, SHA-256 and package diff | Original worktree changes and both original stashes preserved. FND loader copy hash de72b67f1d0fbb7f1eb75bf6486756dbeb529e8dd2352707b184245b8af83932 and CAT router copy hash 6e807fa4c508e7aeee8f78f8f803d705b87414c0c7db7bfc90a73d53c671b017 equal their SET sources. No dependency/lockfile change. |

**Observed API/security/content coverage:** Actual startServer/runtime with the one lifecycle DB and explicit new temporary upload root; explicit migration upgrade from pre-cat_005 prefix to all new CAT/HOME migrations and rerun. Public unconfigured homepage 503, initial inactive hero rejected with no persisted files, first valid active image creates version 1. Fixed public key order, active safe slide DTOs, bounded CAT categories/curated products, no private version/path/token/hash fields. Anonymous admin 401/customer-only 403, valid admin precedence with both cookies; cross-origin writes blocked before files. Production configured HTTPS Origin accepted independently of request/forwarded host, wrong Origin rejected, expired session denied while public reads still work. No auth cookie changes by HOME.

Hero tests cover last-active delete/deactivation rejection, competing active creates at the three-slide boundary (one 201/one 409), row-version concurrent update conflicts, ordering, valid inactive lifecycle, image replacement, and cleanup of removed image files after commit. Injected failure after an actual SQL image UPDATE rolls back original metadata/image reference, removes only newly staged file and retains old files. Stale update/multiple-image requests do not leave extra files. Unit compensation/post-commit cleanup failure proves committed new files stay present and responses expose only cleanupPending, not internal paths.

Banner tests create both fixed slots, show active text, disable either to null, reject third slot and stale CAS, and allow one of two competing edits. Curation tests atomically choose eight, reject ninth/missing/duplicate IDs without state change, allow one same-revision whole-set writer and reject stale competition. Real CAT create/update/setFlags/delete mutations advance list revision on membership change, so stale HOME replacement fails. Unavailable canonical selections are private but excluded from public purchase display; deletion clears flags/revision and public data. Injected failure after the first actual flag UPDATE rolls back all flags and list revision. Content/selection state survives real HTTP server and DB-pool recreation.

**Second-pass validation fixes:** Initial focused/full runs already passed. Source review found encoded CTA output could exceed the 2048-character storage bound even when raw Unicode input fit, and JavaScript dollar-end regex anchoring could admit trailing line separators in IDs. Added normalized output/control checks to HOME CTA validation, exact BigInt string round-trip validation to HOME IDs and the new CAT bulk command, plus regression assertions (including 100 emoji size + 100 emoji color, newline IDs and links). Repeated focused/full checks after those source changes: final logs above are authoritative. No false failing-test history is invented; these were review-discovered gaps fixed before final verification. No claim is made of rewriting all legacy CAT validation.

**Source/ownership review:** Re-read HOME-001 and backend portions of AC-HOME-001/002. Reviewed all HOME SQL/input/repository/service/router/manifest/tests, CAT revision/read/replace/legacy-writer diff, and reused FND/CAT source seams for exact validation, parameterization, lock ordering, conflict behavior, image ownership/cleanup, actor derivation, sensitive/error exposure and source drift. HOME SQL touches only its own tables; CAT SQL stays in CAT repositories behind named read/command services. New migrations only, previous applied SQL files unchanged. No frontend, new pool/dependency/env reader, existing application DB/server/.env access, source publication or unrelated original-worktree edits. This is self-verification, not a claimed independent review.

**Limits / disposition:** HOME-001 implemented/verified locally, formal status blocked by original mandatory docs validator; feature 0/4 and both Passed boxes unchecked. Full FE/carousel/responsive/browser/consumer/CAT/UI acknowledgement, normal frozen baseline/merge, production load/hosting/isolation/migration/recovery/security acceptance remain unrun/separate. Category limit/order and global list revision are documented in A-014/CAT contract. HOME/CAT read snapshots are separate transactions, no global single-instant projection guarantee. Existing FND file compensation does not promise crash/distributed atomicity; cleanupPending/ambiguous commit/orphan inventory need explicit approved reconciliation, no blind retry/job. Global migration ordering/interruption rules are unchanged, no existing DB recovery attempted. Planned subject feat(HOME-001): add homepage content API; completion commit None. No commit/push/PR/merge/deploy or next task. Review handoff: HOME contracts §14, CAT §17, new HOME source, CAT revision/merchandising/legacy writer and reused mount seams against these observed checks.


## 2026-11-06 — User-authorized HOME-001 checkpoint publication

The user explicitly requested uploading SET and HOME to GitHub. HOME-DEC-003 authorizes one preservation checkpoint for HOME-001 and non-force push of work/HOME-backend to origin, separately from the other worktree. Planned subject: `chore(HOME-001): checkpoint verified homepage APIs`. HOME-001 remains formally blocked, feature 0/4; this does not accept or close the task. Original required docs validation remains BLOCKED / NOT RUN; all full feature/FE/INT/hosting/recovery/security/merge gates and unchecked acceptance boxes remain unchanged.

Existing observed verification: 168 unit / 105 isolated integration, lint/build/diff passed, no failed/cancelled/skipped tests. No new code checks claimed during this docs/Git-only publication. Include only this task's source/tests/approved shared-owner amendments/docs. Preserve original CAT/AUTH and the other feature's work; no frontend, DB/env access, PR/merge/deployment or next task. The resulting checkpoint hash and observed push result are reported after execution rather than invented in a self-referencing follow-up commit. Earlier local/uncommitted/no-publication statements remain historical, superseded only for this authorized publication.

## 2026-12-26 — HOME-001 backend closeout verification

**Baseline and scope:** `work/HOME-backend`, published implementation checkpoint `2ef9a4e`, Node 24 and disposable MySQL 8.4.13. HOME-DEC-002/CAT-DEC-011 cover the CAT read and atomic selection command; FND storage and the AUTH admin guard remain the existing composition dependencies. The HOME-001 rerun covers the backend portions of AC-HOME-001 and AC-HOME-002. Feature-wide UI and live composition gates remain assigned to HOME-002–004.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused HOME | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1 server/src/features/homepage/services/homepage.test.js server/src/features/homepage/routes/homepage.integration.test.js` | 15 passed, zero failed, cancelled or skipped |
| Unit suite | `npm run test` | 168 passed, zero failed, cancelled or skipped |
| Integration suite | Run all 14 `*.integration.test.js` files under `src`, `server/src` and `tests` with `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1`, passing the sorted paths as arguments | 105 passed, zero failed, cancelled or skipped |
| Lint and build | `npm run lint`; `npm run build` | Both passed |
| Original documentation validator | `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .` | Passed against the backend checkout |

The source checkpoint already contains the additive HOME/CAT migrations, ordered public projection, admin session and origin checks, hero and banner invariants, image compensation, and revision-checked CAT curation. This closeout updates delivery evidence. When preparing the integration baseline, preserve the newer image transaction preservation hook present on `main`.

## 2026-12-26 — HOME backend integration and API handoff

**Baseline:** `feature/HOME-integration` from `main` `a565581` and `work/HOME-backend` `6dfe599`. The merged production JavaScript and migration SQL match the main baseline, including the newer HOME image transaction marker and `cat_005`. The existing CAT migration assertions and the HOME backend suites are present together.

| Check | Command or procedure | Observed result |
|---|---|---|
| Focused HOME | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1 server/src/features/homepage/services/homepage.test.js server/src/features/homepage/routes/homepage.integration.test.js` | 15 passed |
| Unit | `npm run test` | 309 passed |
| Integration | Run the project's sorted `*.integration.test.js` files under `src`, `server/src` and `tests` via `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1` using disposable MySQL 8.4.13 | 134 passed |
| Production wiring | `npm run test:production` | 4 passed with the Foundation fake database fixture |
| Repository | `npm run lint`, `npm run build`, original documentation validator and staged whitespace review | Passed |

All reported suites had zero failures, cancellations or skips. Focused tests exercised the real HTTP API, protected admin flow, storage, public section ordering, CAT projections and curation. The existing CAT navigation and UI-003 shell are present on the frozen baseline. HOME-002 owns browser, responsive, carousel and UI acceptance for the public page; the approved Swiper package will be wired during that task.

## 2026-12-26 — HOME-002 frontend and Swiper verification

**Scope:** HOME-002 on `work/HOME-frontend` from frozen baseline `55874d6`. Evidence covers the frontend portion of AC-HOME-001.

| Check | Procedure | Observed result |
|---|---|---|
| Focused component and API | `node --test --test-isolation=none src/features/homepage/public/homepage.component.test.js` | 5 passed with zero failed or skipped. Includes the root manifest, frozen request and response shape, bound and unsafe-data rejection, ordered sections and links, retry, empty and optional content, lazy images and axe rules in the DOM. |
| Unit | `npm run test` | 314 passed with zero failed or skipped. |
| Live Chrome and Swiper | Build with `npm run build`; run headless Chrome against loopback HTTPS on the actual Express app with freshly migrated disposable MySQL 8.4.13 and synthetic images | Verified the live 503 and retry to 200, no-store header, one-slide and three-slide modes, keyboard and touch navigation, wraparound, reduced-motion speed, inactive slide isolation and focus, stored images, nullable Banner 2, order and category route. Layout fits at 390, 768 and 1440 CSS px. |
| Repository | `npm run lint`, `npm run build`, original documentation validator and staged whitespace review | Passed. |

The verification uses synthetic campaign content in a disposable fixture. HOME-003 and HOME-004 acceptance remain separate.

With the fixture pool limited to two connections, simultaneous HOME and footer reads could produce a transient 503. The shared query retry policy recovered to 200 in Chrome. An unconfigured homepage still showed the retry state after the bounded automatic retry.

## 2026-12-26 — HOME-003 admin interface verification

**Scope:** HOME-003 on `work/HOME-frontend` from `412a8ae`, against the frozen API-HOME-002 baseline. Evidence covers the frontend and its HTTP composition for AC-HOME-002.

| Check | Procedure | Observed result |
|---|---|---|
| Focused frontend | `node --test --test-isolation=none src/features/homepage/admin/homepage-admin.component.test.js` | 7 passed. Covers API payloads, form validation and numeric versions, hero CRUD and image warnings, two fixed banner slots, bounded CAT selection across pages and shared revision, access states, retry, and the category owner link. Includes DOM accessibility checks. |
| Full unit | `npm run test` | 321 passed. |
| HOME HTTP | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1 server/src/features/homepage/routes/homepage.integration.test.js` | 10 passed against disposable MySQL 8.4.13. |
| Live browser | Built app on loopback HTTPS in headless Chrome, real Express API, newly migrated disposable MySQL | Verified anonymous and expired access, image upload, versioned hero update, last-active rejection, banner setup, CAT selection, stale revision/reload, and layout at 390, 768 and 1440 CSS px. |
| Repository | `npm run lint`, `npm run build`, original documentation validator and staged whitespace review | Passed. |

Reported automated checks had zero failures, cancellations or skips. Full feature acceptance and lane integration remain with HOME-004.

## 2026-12-26 — HOME frontend merge and HOME-004 verification

**Scope:** local `feature/HOME-integration` after merging backend baseline `55874d6` and frontend tip `438da6d` at `3d78112`. The merge tree matched the frontend tip. HOME-004 extends the HOME-owned HTTP test with cross-feature CAT assertions. Production code and dependency contents were verified on the merged tree.

| Check | Command or procedure | Observed result |
|---|---|---|
| Post-merge unit | `npm run test` | 321 passed. |
| Post-merge integration | Run all 18 sorted integration test files under `src`, `server/src` and `tests` via `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1` | 134 passed with disposable MySQL 8.4.13. |
| Production wiring | `npm run test:production` | 4 passed using the existing Foundation fake database fixture. |
| Focused HOME after cross-feature assertion | `FND_DISPOSABLE_MYSQL_TESTS=1 node --test --test-concurrency=1 server/src/features/homepage/services/homepage.test.js server/src/features/homepage/routes/homepage.integration.test.js src/features/homepage/public/homepage.component.test.js src/features/homepage/admin/homepage-admin.component.test.js` | 27 passed. Confirms the same purchasable summary in HOME and CAT, that unavailable selections remain privately selected but absent publicly, and that deleted entries are removed from CAT detail and public HOME. Existing coverage verifies 1–3 active slides, eight-item curation limit, authentication/Origin, validation, failure compensation, and numeric revision conflicts. |
| Live public browser | Built app over loopback HTTPS, Chrome and disposable MySQL | Passed 503/retry, no-store projection, one and three slides, fixed section order and conditional banner, image loading, keyboard/touch controls, wraparound, focus and reduced motion at 390/768/1440 CSS px. Reviewed layout captures. |
| Live cross-feature browser | Built app over loopback HTTPS, Chrome and disposable MySQL with real HOME, CAT, AUTH and SET handlers | Passed admin image upload and edits appearing on the public page, active-slide protection, banner and curated saves, CAT category/filter/detail/See More navigation, unavailable/deleted product transitions, SET footer data/privacy, expired/anonymous session, stale revision and reload, and responsive admin layout. Axe found zero WCAG A/AA violations in the sampled populated public and admin main regions. |
| Repository | `npm run lint`, `npm run build`, original docs validator and staged whitespace check | Passed. |

All reported automated suites had zero failures, cancellations, or skips. AC-HOME-001 and AC-HOME-002 passed locally. HOME is merge-ready; Hostinger and release verification remain separately owned.

## 2026-12-27 — CART contract freeze

Ran the published `cart-core`, `cart-catalog-live`, and `cart-checkout` integration
test files from `work/CART-backend` against an isolated export of `855cbe2` using
Node 24.24.0 and disposable MySQL 8.4.11. The combined run passed 31 of 32 cases.
The final live persistence case received AUTH `RATE_LIMITED` while registering its
fixture customer. Rerunning that case alone with
`--test-name-pattern='preserves the real cart across logout'` on a fresh disposable
server passed. The combined fixture's interaction with the AUTH limit remains relevant
when composing the full CART integration suite. The original documentation validator
and `git diff --check` passed on the freeze change.

## 2026-12-27 — CART-003 frontend verification

| Check | Procedure and observed result |
|---|---|
| CART frontend cases | Five tests cover mutation request bodies, version-conflict recovery, unavailable items, confirmation, session expiry, loading and retry, clear, and the exported handler with a test consumer under APP-FND-001. |
| Unit and component regression | `npm run test` on Node 24.24.0 passed 326 tests with zero failures or skips. |
| Lint and build | `npm run lint` and `npm run build` passed on Node 24.24.0. |
| Responsive and keyboard | Built route on a temporary fixture HTTP server in Chrome. At 375, 768 and 1440px it had no horizontal overflow. The summary stacked at the first two sizes. Enter opened the remove dialog, Tab reached confirmation, and Escape returned focus to the trigger. |
| Outstanding closeout | Mount the CART-owned handler through the separate FND task and verify the first add directly from Product Details. Full live CART integration remains CART-004. |

The UI uses the server projection for price, quantity and availability. The checkout
control links to the ORD route when it is registered and the cart is eligible.

## 2026-12-27 — CART-003 closeout after FND registration

| Check | Observed result |
|---|---|
| Foundation registration | FND-001 follow-up `a1bd92f`. Twelve focused discovery, action lifecycle and routing tests passed. |
| Frontend and regression | `npm run test -- cart` reported 54 passes and `npm run test` passed 327 tests on Node 24.24.0. Lint, production build and documentation validator passed. |
| First live add | Built frontend in Chrome, same-origin loopback proxy to real Express in test mode and freshly migrated disposable MySQL 8.4.11. CAT admin endpoints created the synthetic product. AUTH registered the customer and Chrome used the resulting session cookie. |
| Direct product entry | Opened the product URL directly. No CART request preceded the selection of Black, size M and activation of Add to cart. GET of the current cart followed by POST of the versioned item both succeeded while the browser was still on Product Details. The page announced success. |
| Cart readback | Followed View cart. Verified the variant, quantity 1 and EGP 87.51 after the cart GET. Closed the app, browser and test database. |
| Remaining feature gate | CART-004 owns full INT acceptance, including persistence, isolation, stale-variant and concurrency scenarios in the integration composition. |

Planned local subject `feat(CART-003): build cart experience`. The responsive and
keyboard results above are fixture-backed. First-add evidence uses the real API.

## 2026-12-27 — CART-004 integration closeout

| Check | Observed evidence |
|---|---|
| Composition | `2d9ab52` joins frontend `9fa1801` and backend `42b2e99` on `feature/CART-integration`. Conflict resolution retained the newer CAT/ORD owner records, CAT migration test and frozen CART contracts. Historical backend records remain in the merge parent. |
| Focused tests | `npm run test -- cart` reported 72 passes and `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration -- cart` reported 53 passes, including the runner's unmatched file wrappers. The direct CART live suite passed all six cases. |
| Full suites | `npm run test` passed 345 tests. `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` passed 169 tests. Both had zero failures and zero skips under Node 24.24.0 with MySQL Community 8.4.11. |
| Browser and accessibility | On the built frontend with a loopback proxy to real Express and disposable MySQL, Chrome added directly from Product Details, changed quantity to 3, hid the cart on logout, showed an empty cart for a second account, and restored the first cart on login. A real CAT edit refreshed the displayed total, marked the variant unavailable and blocked the checkout control. The page fit 375, 768 and 1440px. CART-003 keyboard checks cover Enter, Tab and Escape on the same dialog. |
| Live ORD and failure cases | The quote endpoint rejected an unavailable variant. ORD rejected a stale price quote and preserved the active cart, then accepted the refreshed quote, stored current totals and cleared the exact cart version. Replaying the order preserved a replacement cart. Existing tests exercised concurrent mutations, rollback, CSRF, ownership and transaction locks. |
| Repository checks | `npm run lint`, `npm run build`, the original documentation validator and whitespace review passed. |

The CART live persistence fixture starts with a fresh app-local AUTH admission window.
The merged browser has no ORD checkout page, so the CART control and the live ORD quote
and order APIs were verified through their respective entry points. No hosting database
was used. Planned local subject `test(CART-004): verify cart persistence and isolation`.

## 2026-12-27 — CART local main post-merge verification

Merge `3e85587` combined main `855cbe2` with `feature/CART-integration` at `5f05f20`.
The merge tree matched the integration branch tree. All checks below ran on local main.

| Check | Procedure and result |
|---|---|
| Unit and component suite | `npm run test` on Node 24.24.0 passed 345 tests, zero failures or skips. |
| Integration suite | `FND_DISPOSABLE_MYSQL_TESTS=1 npm run test:integration` on Node 24.24.0 and disposable MySQL 8.4.11 passed 169 tests, zero failures or skips. Covered CART, AUTH, CAT and ORD behavior and HOME regressions in the merged tree. |
| Production startup and build | `npm run test:production` built the frontend and passed all four Foundation production wiring checks with its test database adapter. |
| Live Chrome | Built frontend with same-origin loopback proxy to real Express and disposable MySQL. Verified first add from Product Details, quantity update, logout denial, second-account isolation, owner return, current pricing and stale-variant checkout block. No horizontal overflow at 375, 768 and 1440px. |
| Repository | `npm run lint`, the original documentation validator, and whitespace checks passed. |

All four CART tasks and both feature acceptance criteria are complete. Verification used
local test infrastructure. Planned documentation commit `docs(CART-004): record post-merge verification`.
## Administrator account settings

AUTH-011 verifies the account forms, API responses and sign-in recovery with contract fixtures. AUTH-012 verifies AC-AUTH-004 through AC-AUTH-008 with the live API, browser and isolated database. Both checks are planned. See the [AUTH acceptance criteria](../02-FEATURES/identity-accounts/02-acceptance-criteria.md).
