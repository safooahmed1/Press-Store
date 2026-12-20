# Change Log — Catalog and Discovery

No implementation activity recorded.

## 2026-12-20 — CAT public contract preparation

The user approved correcting UI-CAT-001 to `catalog-add-to-cart` and using the implemented final discounted unit price for public price filters. Added the public-read baseline and the CART consumer reference. The existing backend branch has a different development baseline; task tracking is reconciled with provenance, and its detailed history remains on `origin/Back-end`. The user approved proceeding in response to the BE/FE acknowledgement or authority request; no separate named signoffs are claimed. Initial CAT-004 frontend freeze is recorded under CAT-DEC-014; FE fixture checks and later live API integration remain separate. No new CAT implementation, acceptance or feature completion is claimed. Planned documentation task subject: `docs(DOCS-CAT-001): freeze catalog frontend contracts`.

## 2026-12-20 — CAT-004 frontend work started

Started CAT-004 on `work/CAT-frontend` from frozen baseline `ed638b4`. A-021 records the noncritical `/shop` compatibility redirect required by the existing customer navbar. Use the existing UI design tokens: white canvas, black type/structure, red actions, Archivo/Noto Sans Arabic, and responsive editorial product imagery; avoid introducing a new palette or shared UI changes. Fixture-only work cannot complete live CAT integration.

## 2026-12-20 — CAT-004 fixture-backed storefront

Implemented the public Shop and Product Details, production HTTP adapter, gallery, supported filters, pagination, variant/quantity validation and frozen cart intent without cart persistence. Focused fixture tests, Node 24 catalog command, lint, build, and responsive browser smoke passed as recorded in verification-matrix §21. API-CAT-001 live integration and CART consumer integration remain open; CAT-005 is not started. The Vite development proxy currently excludes `/uploads`, so the browser fixture smoke used a temporary same-origin proxy for images; this is not a live storage check. Planned task subject: `feat(CAT-004): build storefront catalog experience`.
