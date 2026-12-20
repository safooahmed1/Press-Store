# Assumptions Register

| Assumption ID | Status | Affected Doc | Assumption | Confirmation Needed |
|---|---|---|---|---|
| A-001 | Pending Confirmation | ORD contracts, checkout copy, cleanup job | “3–7 days” means an unpaid Cash on Pickup order auto-cancels at the maximum boundary: exactly 7 calendar days after creation; no automatic cancellation occurs on day 3. | Confirm the exact automatic cutoff or replace it with another deterministic rule. |
| A-002 | Confirmed by user approval 2026-10-23 | database-rules, FND contracts; FND-DEC-002 | Use `mysql2/promise`, explicit parameterized SQL, and forward SQL migrations with an FND-owned runner; no ORM, query builder, or additional migration framework. | None for technology selection. Exact driver version/compatibility and hosting MySQL engine/version, TLS requirements, connection limits, and migration privileges remain unverified; see FND-DEC-002. |
| A-003 | Confirmed by user 2026-10-28 | UI and content contracts | Launch copy is English-first; V1 does not include a runtime language switch or translation system, and layouts tolerate Arabic RTL content. | None for UI-001; feature owners still supply their own copy. |
| A-004 | Pending Confirmation | SET contracts, footer | Social links are optional settings and hidden when empty because the PRD does not name required networks. | Confirm required social networks, if any. |
| A-005 | Pending Confirmation | AUTH contracts | Customer phone numbers are normalized to Egyptian `+20` E.164 form and must be unique. | Confirm whether non-Egyptian customer numbers must be supported. |
| A-006 | Pending Confirmation | branch-plan, integration-plan | Use merge commits for local/remote feature integration so task commits remain visible; do not merge until the user explicitly authorizes it. | Confirm `merge`, `squash`, or `rebase` before the first merge. |
| A-007 | Confirmed by user 2026-10-28 | UI feature and visual QA | The user supplied `design-reference/home.png`, `product.png`, and `shop.png`; they guide UI-001 without being copied literally or staged as production assets. | None for UI-001. |
| A-008 | Confirmed 2026-10-30 | FND contracts §13; FND-DEC-006 | Immediate feature directories use `manifest.js` with a named `feature` export. Client manifests compose through React Router and permit static paths plus named dynamic parameters; server manifests mount Express routers below `/api/v1`. | User approved the routing architecture amendment; future feature owners register routes only through their manifests. |

## 2026-10-23 — A-002 confirmation history

A-002 previously remained pending: explicit SQL migrations and a small parameterized MySQL query layer were proposed, with the concrete driver to be chosen during FND-002 and any required ORM/query builder awaiting confirmation. User approval of FND-DEC-002 D2 confirms the choice above; it does not claim dependency installation, database connectivity, hosting compatibility, or task completion.

## A-011 — CAT public read pagination and presentation bounds

Active noncritical implementation assumption recorded on `origin/Back-end` for CAT-002: product, category and brand reads default to page 1 and page size 24, with maximum page size 48 and maximum page 100000. Results use ascending resource ID order. Product details reject query parameters. Categories and brands use paginated `data.items` and `meta`; category items include an image URL. Color and size filters match the same active variant. Products with no active variants remain browseable without variant filters. These are implementation bounds, not quoted PRD requirements; see CAT contracts §3 and CAT-DEC-014 for the CAT-004 frontend baseline.

## A-021 — Customer navigation shop alias

Active noncritical integration assumption for CAT-004: the existing UI-owned customer navbar links to `/shop`, while the CAT-owned canonical Shop route is `/products`. CAT supplies a client redirect from `/shop` to `/products`, preserving query parameters, without editing the shared navbar or changing the canonical route. This compatibility alias is not a PRD requirement and can be removed through normal owner coordination if the shared navigation is corrected.

## A-022 — CAT admin list and multipart implementation bounds

Active noncritical implementation assumption frozen for CAT-005: admin product/category/brand lists use the same `page`/`pageSize` bounds as A-011 (default 1/24, maximum 48, maximum page 100000, ascending resource ID), and image mutations use the existing CAT-003 multipart protocol and STO-FND-001 limits (one `data` JSON field, at most four `images` parts, 5 MiB per file, four files, 64 KiB metadata, 6 parts, and a 4×5 MiB+128 KiB total body bound). These implementation bounds are not quoted PRD requirements; see CAT contracts §3 and CAT-DEC-015 for the CAT-005 frontend baseline.
