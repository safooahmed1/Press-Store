# Change Log — Catalog and Discovery

No implementation activity recorded.

## 2026-12-20 — CAT public contract preparation

The user approved correcting UI-CAT-001 to `catalog-add-to-cart` and using the implemented final discounted unit price for public price filters. Added the public-read baseline and the CART consumer reference. The existing backend branch has a different development baseline; task tracking is reconciled with provenance, and its detailed history remains on `origin/Back-end`. The user approved proceeding in response to the BE/FE acknowledgement or authority request; no separate named signoffs are claimed. Initial CAT-004 frontend freeze is recorded under CAT-DEC-014; FE fixture checks and later live API integration remain separate. No new CAT implementation, acceptance or feature completion is claimed. Planned documentation task subject: `docs(DOCS-CAT-001): freeze catalog frontend contracts`.

## 2026-12-20 — CAT-004 frontend work started

Started CAT-004 on `work/CAT-frontend` from frozen baseline `ed638b4`. A-021 records the noncritical `/shop` compatibility redirect required by the existing customer navbar. Use the existing UI design tokens: white canvas, black type/structure, red actions, Archivo/Noto Sans Arabic, and responsive editorial product imagery; avoid introducing a new palette or shared UI changes. Fixture-only work cannot complete live CAT integration.

## 2026-12-20 — CAT-004 fixture-backed storefront

Implemented the public Shop and Product Details, production HTTP adapter, gallery, supported filters, pagination, variant/quantity validation and frozen cart intent without cart persistence. Focused fixture tests, Node 24 catalog command, lint, build, and responsive browser smoke passed as recorded in verification-matrix §21. API-CAT-001 live integration and CART consumer integration remain open; CAT-005 is not started. The Vite development proxy currently excludes `/uploads`, so the browser fixture smoke used a temporary same-origin proxy for images; this is not a live storage check. Planned task subject: `feat(CAT-004): build storefront catalog experience`.

## 2026-12-20 — CAT-005 admin contract preparation

Added the frozen `API-CAT-002` admin frontend baseline (transport, authorization, DTOs, multipart protocol, pagination, validation, mutation responses, and error behavior) under CAT-DEC-015 and implementation-bound assumption A-022. The baseline matches the admin code on `work/CAT-frontend` `f84a151`, with the unchanged core matching accepted CAT-003 checkpoint `a6603ca`; this is documentation preparation only. Documentation validator, source comparison, lint, and whitespace evidence are recorded in verification-matrix §22. No CAT-005 UI implementation, server behavior change, live API/storage/browser check, feature acceptance, merge, push, or release is claimed. Planned documentation task subject: `docs(DOCS-CAT-002): freeze catalog admin frontend contract`.

## 2026-12-20 — CAT-005 frontend work started

Started CAT-005 on `work/CAT-frontend` with the frozen API-CAT-002 baseline. The user approved the bounded manifest route-registration addition recorded in CAT-DEC-016. Use existing UI-UI-005 white/black/red semantic tokens and Archivo typography: compact, left-aligned catalog rows and clear sectioned editing forms, with no new palette, shared shell, or decorative dashboard; mobile layouts stack the same controls. Fixtures are test/development-only and do not satisfy CAT-006 live integration.

## 2026-12-20 — CAT-005 fixture-backed admin frontend

Implemented paginated admin product/category/brand lists and forms, versioned edits/deletions, product image ordering and uploads, explicit variants/availability, flags, safe error and recovery states, and real HTTP adapter. Focused fixture, accessibility, catalog command, lint/build, and responsive browser fixture evidence are recorded in verification-matrix §23. The FE lane is ready for integration; fixture success does not establish real authentication, MySQL, storage, server conflict behavior, or feature acceptance. Admin-wide navigation composition remains ADM-owned. Planned task subject: `feat(CAT-005): build admin catalog experience`.

## 2026-12-21 — CAT-005 admin access correction

All nine admin catalog routes verify the admin session before mounting private views or issuing catalog requests. A 401 shows inline sign-in recovery and offers the admin login action when the AUTH route is registered. A 403 shows a forbidden state without retry. Catalog reads and mutations that deny access close the private view, discard its page-scoped cache, and ignore late responses. The server guard and public storefront behavior remain unchanged. Fixture verification includes a fresh CAT-004 regression run. See verification-matrix §24. Planned correction subject `fix(CAT-005): guard admin catalog screens and handle expired sessions`.

## 2026-12-21 — CAT-005 AUTH manifest compatibility

Limit admin login route discovery to the production AUTH manifest and verify the default login action with AUTH present and absent. CAT-004 storefront regression passed. Planned local subject `fix(CAT-005): discover only the AUTH route manifest`. See verification-matrix §25.
