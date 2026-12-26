# Decisions — Homepage Merchandising

## HOME-DEC-001 — Catalog owns product merchandising flags

- **Status:** `approved`
- **Date:** 2026-10-18
- **Decision:** HOME owns the curation workflow/UI but changes Best Seller/New Arrival through CAT's CMD-CAT-001; no duplicate selection table is introduced.
- **Rationale:** The PRD defines flags on Product and asks for manual homepage selection; one canonical representation avoids duplication.
- **Alternatives:** HOME-owned join tables duplicating product flag state.
- **Consequences:** CAT contract must freeze before HOME-001 and enforce max-eight atomically.
- **Affected contracts/tasks:** HOME-001–HOME-004; CMD-CAT-001.


## HOME-DEC-002 — Approved HOME-001 early start and CAT consumer amendment

- Status: explicitly approved by user, 2026-11-06 after preflight.
- Create work/HOME-backend separately from published a6603ca; preserve all existing CAT/SET/AUTH work. Reuse only the already approved FND nested-mount / CAT owned-resource guard changes from SET, including their regression/fixture prefix changes, not SET implementation or its uncommitted business state.
- Approve CAT-owned READ-CAT-002 bounded category/curated projections and atomic versioned replacement of each flag selection list, using the CAT curation lock and an additive revision migration; existing single-product flag writers must participate in revision updates. No HOME-owned product writes/duplicate selection tables.
- First hero is active; thereafter 1–3 active slides, max-eight products each list. Public homepage unavailable before valid hero setup. Both banners may be disabled/absent and return null; this explicitly updates banner1 nullability.
- Hero CTA links are internal product/detail/filter routes only. Existing max-eight/ownership/image/session policies remain intact. No frontend, new dependency, existing DB/env access, commit/push/merge/deploy or next task. Original docs validator BLOCKED / NOT RUN, no completion waiver.


## HOME-DEC-003 — User-authorized HOME-001 checkpoint and push

- Status: explicitly authorized by user, 2026-11-06.
- Preserve HOME-001 with its approved shared changes in one checkpoint on work/HOME-backend, planned subject chore(HOME-001): checkpoint verified homepage APIs; non-force push origin/work/HOME-backend.
- HOME-001 remains formally blocked, feature 0/4; this does not accept or close the task. Original docs validator BLOCKED / NOT RUN; no fabricated acceptance/completion/merge/release pass.
- Existing observed checks: 168 unit / 105 isolated integration, lint/build/diff passed. No new tests claimed for publication-only work.
- Resulting hash/push evidence will be reported after execution, no hash-only follow-up commit. No frontend, original-worktree overwrite, existing DB/env access, PR/merge/deploy or next task authorization.

## HOME-DEC-004 — Freeze the HOME frontend API baseline

- **Status:** User-authorized baseline freeze, 2026-12-26.
- **Decision:** Freeze API-HOME-001 and API-HOME-002 as documented in HOME contracts §§3 and 14–15 on `feature/HOME-integration`.
- **Provenance:** The integration branch starts at `main` `a565581` and incorporates `work/HOME-backend` `6dfe599`. The existing HTTP contract and newest migrations, CAT tests, and image transaction preservation behavior are carried forward.
- **Consumers:** HOME-002 consumes the public projection together with the existing CAT navigation contract and UI-003 shell. HOME-003 consumes the admin contract. This records the user's freeze instruction. Separate named frontend owner signoff has not been recorded.
- **Next gate:** Use the frozen integration HEAD as the base of `work/HOME-frontend` when HOME-002 is authorized. UI and end-to-end HOME acceptance remain with HOME-002–004.

## HOME-DEC-005 — Public carousel and empty section behavior

- **Status:** Implemented for HOME-002, 2026-12-26.
- **Decision:** Use the approved Swiper client dependency with manual controls and touch gestures. Keep focus on the controls, announce the current slide, and omit controls for a single slide. Manual navigation respects reduced motion. Empty product sections keep their headings and Shop links in the fixed sequence, and absent banners are omitted.
- **Composition:** The HOME feature manifest registers only `/` for HOME-002. Reuse the shared customer shell and the current CAT list, detail and category filter routes. These presentation choices preserve the frozen API and catalog rules.

## HOME-DEC-006 — Homepage administration interaction

- **Status:** Implemented for HOME-003, 2026-12-26.
- **Decision:** Register the protected HOME route through the feature manifest and use the shared AdminLayout. Keep one editor open at a time. Reveal a reload action on stale or uncertain writes, with an explicit label when reloading discards the draft.
- **Ownership:** Use the paginated CAT product list to choose products. CAT continues to own product and category management. The admin UI uses the frozen API-HOME-002 versions, media and error semantics.
