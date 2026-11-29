# Public backend security attestation

Candidate: SEC-01 authentication abuse protection, SEC-02 ambiguous-COMMIT image preservation and SEC-03 bounded expired-session cleanup. This is a derived public summary, not production security acceptance.

Source fingerprint: def302f2d42b13df552b0f81162bf760cc30f7b9beb337bbcbfd2b49d0a73e17;263 source/config/test files and24 accepted prerequisite overlay files are unchanged. See source-parity.json. Original private evidence remains unchanged; see private-evidence-digests.json and excluded-private-paths.json. No raw host/process/network data or physical private archive location is published.

Prior accepted evidence: full units365/365, database-free integration80/80; real MySQL focused SEC-03 24/24, SEC-02 26/26, full backend225/225. The80 overlap225; focused/backend/npm subsets and earlier runs are not added. Prior independent reviews recommended PASS WITH WARNINGS. Current offline execution and independent publication review are recorded separately; historical results are not relabeled as fresh runs.

Known limitations: process-local admission counters reset on restart; proxy aggregation/process count need deployment acceptance. Image/DB crash atomicity is not promised; uncertain images require conservative manual reconciliation. Cleanup scheduling remains inactive and requires the documented timeout profile, writer topology and clock/monitoring controls. A hidden-checkout static-file smoke limitation uses a documented nonhidden same-source alias; no serving code changed. Historical sandbox/observation failures remain private with unchanged digests.

Original documentation validator: NOT RUN. The new candidate-specific exception is proposed only. Full AUTH-005, Lane C, HTTPS/proxy/header, database TLS, backup/restore, scheduling/load/monitoring and production security acceptance remain open. No live MySQL, commit, push, deployment or scheduler activation occurs in this preparation.

## Fresh offline verification — 2026-11-30

Focused security units152/152; full units365/365; npm test365/365; database-free integration80/80; lint/build exit0. All selected tests have zero failures, skips, cancellations or blocked files. Focused/npm counts overlap full units. Strict tracked and new-file whitespace checks pass without exclusions. No live MySQL or external network targets were used. Exact relative command/file selection and results are in offline-results.json.

Independent source/ancestry review passes: all33 transferred changes,263 source hashes,24 overlay files,294 exclusions and14 existing worktrees verified. Disclosure review found one remaining host identifier in a public derivative; it was replaced with a neutral assertion. Final independent publication reviews recommend PASS WITH WARNINGS — READY FOR PUBLICATION APPROVAL. The candidate-specific documentation exception remains proposed and requires separate explicit approval.

## Current approved exception — 2026-11-30

**APPROVED EXCEPTION — ORIGINAL VALIDATOR NOT RUN**

The user explicitly approved the candidate-specific exception for the 68-path public-safe candidate with manifest SHA-256 802b38dbcce693b04bc8ebccfae7ba537b5177331120dcd53b2d421252c70373. The frozen manifest and exact approval/delta are in the public security-publication package. Earlier statements that this exception was proposed or pending describe the prior review stage and are superseded only for this approved missing-validator gate.

This approval allows only exception-related public-safe policy/decision/report/receipt and inventory updates. All 263 implementation hashes, 24 overlay hashes and 294 private-only exclusions remain fixed. The original validator was NOT RUN; no pass or replacement equivalence is claimed. The old private candidate exceptions do not transfer. Strict whitespace checks apply to all public candidate paths without exclusions. Separate Git authorization remains required; no full AUTH-005, Lane C, production/release or scheduler acceptance is granted.

### Final approved-exception gate

Independent final amendment review: PASS WITH WARNINGS — READY FOR LOCAL PUBLICATION CHECKPOINT, subject to separate Git authorization. The updated public candidate has72 paths; all263 source/24 overlay hashes and294 exclusions remain exact. Lint/build and strict tracked/new-file whitespace checks pass without exclusions. No staging, commit, merge or push occurred. Original documentation validator: NOT RUN under the explicit candidate-specific exception; no production acceptance is granted.
