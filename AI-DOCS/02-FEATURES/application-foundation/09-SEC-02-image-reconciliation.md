# SEC-02 — Image preservation and manual reconciliation

Status: implemented and offline verified; disposable-MySQL execution requires separate approval. No completion commit is authorized. Filesystem and MySQL are not one atomic resource. An error response can accompany a committed write. Do not blindly retry a mutation.

## Safe manual procedure

1. Obtain explicit operational approval, confirm authoritative database/upload-root identity, and preserve backups plus incident evidence. Never substitute an application/production database in a disposable test.
2. Quiesce every image writer across all processes and resolve outstanding transactions/uncertain connections. A drained HTTP request, elapsed timeout, file age, successful ROLLBACK after failed COMMIT, or one absent-row lookup does not prove non-commit. If transactions cannot be accounted for, STOP and preserve all files.
3. With writers quiesced, take an authoritative consistent DB reference inventory. CAT owns SELECT image_path FROM product_images and SELECT image_path FROM categories; HOME owns SELECT image_path FROM hero_slides. Include all rows: no active/public/deleted filters. Soft-deleted products retain image history; inactive hero slides still reference files. These are owner-approved operator queries, not cross-feature application repository access. Do not use a lagging replica.
4. Inventory the verified upload root read-only without following symlinks. Record opaque published filenames, sizes and hashes in a protected operator report. Inventory private staging files separately. Do not include arbitrary paths or upload bytes in ordinary logs.
5. Compare the union of ALL owner references against published files. Report referenced/present, referenced/missing, unreferenced candidates and unexpected files. An inventory candidate is not deletion authorization. Missing references require incident investigation/backup restoration; do not remove rows or conceal the incident.
6. Reconcile affected records/versions with operator intent before retrying creates/replacements/deletes. Keep both possible image sets while the outcome remains unresolved. A process crash may lose the warning; the complete inventory must not depend on logs or per-request manifests.
7. Any deletion requires separate approval, backups, continued writer quiescence and a fresh authoritative reference check immediately before deleting only approved opaque paths using the existing storage boundary. STOP if writers resume, DB inventory is incomplete, target identity differs, or references/transactions are unresolved. This remediation implements no destructive command or automatic collector.
8. Preserve the report and approvals, verify referenced files remain readable, then resume writers under operational approval. Monitor disk capacity: conservative preservation can leave orphans.

## Verification gates

Offline: focused Node tests; npm test; database-free integration selection; npm run lint; npm run build; git diff --check. No typecheck script exists. The original prescribed documentation validator remains required; if absent, record BLOCKED / NOT RUN.

Live gate, separately approved only: fresh disposable MySQL using existing isolated infrastructure; real COMMIT then injected lost acknowledgement, timeout with explicit barriers and fresh-connection state verification; CAT/HOME create/replace/delete, multi-upload and stale-edit scenarios; complete backend regression including all SEC-01 cases and corrected CART persistence flow; full owned-resource cleanup and independent review.

Full AUTH-005, Lane C, SEC-03, hosting and production security acceptance remain separate.

## 2026-11-30 — Public candidate disposition

Earlier pending/authorization statements above are historical. The accepted source now has the prior verified24/26/225 integration gates; see the public SEC-03 report derivatives and delivery security-publication attestation. No raw archive is included. The new candidate requires separate validation-exception and publication approval; no done/merge-ready or production gate is promoted.
