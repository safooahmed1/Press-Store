# Change Log — Homepage Merchandising

No implementation activity recorded.


## 2026-11-06 — HOME-001 backend content and CAT curation orchestration

Added HOME singleton/hero/banner schema and guarded versioned CRUD/slots, ordered active public projection, image compensation and post-commit cleanup; implemented CAT-owned bounded projections and atomic versioned set replacement with legacy flag-writer coordination and additive revision migration. Reused approved FND nested mounts/CAT scoped guards from SET without importing SET implementation or changing its worktree. Approved HOME-DEC-002/CAT-DEC-011, bounds A-014. Regression tests include CTA canonicalization/encoded length and noncanonical IDs, transactions/limits/storage/scope/Origin/restart. Code evidence in HOME-001 verification appendix. No existing migration edits, dependency, FE, application DB/env access, commit/push/merge/deploy; original docs validator BLOCKED / NOT RUN.


## 2026-11-06 — User-authorized HOME-001 checkpoint publication

The user explicitly requested uploading SET and HOME to GitHub. HOME-DEC-003 authorizes one preservation checkpoint for HOME-001 and non-force push of work/HOME-backend to origin, separately from the other worktree. Planned subject: `chore(HOME-001): checkpoint verified homepage APIs`. HOME-001 remains formally blocked, feature 0/4; this does not accept or close the task. Original required docs validation remains BLOCKED / NOT RUN; all full feature/FE/INT/hosting/recovery/security/merge gates and unchecked acceptance boxes remain unchanged.

Existing observed verification: 168 unit / 105 isolated integration, lint/build/diff passed, no failed/cancelled/skipped tests. No new code checks claimed during this docs/Git-only publication. Include only this task's source/tests/approved shared-owner amendments/docs. Preserve original CAT/AUTH and the other feature's work; no frontend, DB/env access, PR/merge/deployment or next task. The resulting checkpoint hash and observed push result are reported after execution rather than invented in a self-referencing follow-up commit. Earlier local/uncommitted/no-publication statements remain historical, superseded only for this authorized publication.

## 2026-12-26 — HOME-001 backend completion

Verified homepage migrations, public and admin APIs, image lifecycle, slide and banner limits, and atomic CAT curation against the published backend checkpoint `2ef9a4e`. Passed 15 focused, 168 unit and 105 integration tests, lint, build and the original documentation validator. HOME is 1/4 complete. HOME-002 follows the integration baseline and public contract freeze.

## 2026-12-26 — HOME backend integration and API freeze

The local integration branch combines main `a565581` with backend closeout `6dfe599`. The merged tree retains the current CAT migration and regression tests and HOME image transaction handling. The imported HOME suites verify publication, admin limits, authentication, image cleanup and atomic CAT selection. Passed 15 focused, 309 unit, 134 MySQL integration and 4 production-wiring tests. HOME-DEC-004 records the API freeze. HOME-002 is ready for authorization and remains `not-started`.

## 2026-12-26 — HOME-002 public homepage

Registered the root route through the HOME client manifest. The shared customer shell renders the frozen API-HOME-001 projection in order, with Swiper 14.5.0 for manual navigation, bounded curated grids, nullable red banners, filtered category links, and retry and empty states. 5 focused component/API tests, 314 unit tests, lint, build, documentation validation, and live Chrome verification passed. HOME is 2/4 complete. HOME-004 still owns full live feature acceptance.

## 2026-12-26 — HOME-003 homepage administration

Registered `/admin/homepage` through the HOME manifest. The existing admin shell hosts hero create, edit and delete, two banner slot editors, and paginated CAT selectors for both curated lists. Admin writes use the frozen API-HOME-002 transport and current versions. The UI displays image cleanup warnings, reloads after a conflict or uncertain write, and removes private content when access expires. Category management links to the CAT owner route. 7 focused frontend checks, 321 unit checks, 10 disposable MySQL HTTP checks, and live Chrome verification passed. Frontend lane is ready for explicitly authorized integration. HOME is 3/4 complete.

## 2026-12-26 — HOME-004 integration acceptance

Integrated `work/HOME-frontend` `438da6d` locally at `3d78112`. Verified the public and admin homepage together, including CAT product and category navigation, unavailable/deleted product handling, SET footer data, slide/image constraints, curation bounds and revision conflicts. Both HOME acceptance criteria passed. HOME is 4/4 and merge-ready on the integration branch.
