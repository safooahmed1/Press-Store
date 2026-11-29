# SEC-03 MySQL verification — public derivative

This summary describes prior accepted disposable-local-MySQL execution on unchanged source. It does not claim a fresh database run for the public candidate. Original private receipts remain intact; their digests and the263-file source fingerprint are published under ../../03-DELIVERY/security-publication/.

| Prior gate | Passed | Failed | Skipped | Cancelled | Blocked |
|---|---:|---:|---:|---:|---:|
| SEC-03 focused MySQL |24|0|0|0|0|
| SEC-02 real COMMIT/image safety |26|0|0|0|0|
| Full backend integration |225|0|0|0|0|

The latest execution phases total275 cases. The80 database-free cases are included in225. SEC-01 MySQL3, HTTP10, CART persistence5 and ORD expiry4 are subsets; earlier runs are not added to these totals.

## Verified behavior

The actual DELETE plan used sessions_expiry as a range index without filesort. Tests covered expiry equality and microsecond boundaries, both scopes, active authentication, deletion bounds, fixed cutoff, lifecycle races, named locks, partial committed batches, lost acknowledgements, query/lock timeouts, interruption recovery and runner teardown. Dedicated job-connection/autocommit/timeout behavior was checked.

Real COMMIT followed by injected missing acknowledgement retained referenced images. Existing catalog/homepage, authorization, cart persistence, orders, checkout, idempotency and transaction regressions passed. No uncertain-image garbage collector or automatic mutation retry was added.

## Isolation and limitations

The accepted run used fresh owned disposable fixtures, scoped credentials and cleanup guards. Owned cleanup and source/evidence fingerprints passed. A valid host-level before/after audit reported preservation of unrelated system-service identity/listener state without querying system database contents. Raw workstation-wide captures are intentionally private; public summaries expose assertions and digests, not process/network inventories. Earlier invalid observation warnings remain historical and are not retroactively converted into passes.

Independent execution review recommended PASS WITH WARNINGS for the bounded remediation. This attestation is not independently replayable raw evidence; controlled review of originals remains possible. The original documentation validator was NOT RUN. Full AUTH-005, Lane C, deployment/operational and production security acceptance remain open. No live tests run during public-candidate preparation.

## Current approved exception — 2026-11-30

**APPROVED EXCEPTION — ORIGINAL VALIDATOR NOT RUN**

The user explicitly approved the candidate-specific exception for the 68-path public-safe candidate with manifest SHA-256 802b38dbcce693b04bc8ebccfae7ba537b5177331120dcd53b2d421252c70373. The frozen manifest and exact approval/delta are in the public security-publication package. Earlier statements that this exception was proposed or pending describe the prior review stage and are superseded only for this approved missing-validator gate.

This approval allows only exception-related public-safe policy/decision/report/receipt and inventory updates. All 263 implementation hashes, 24 overlay hashes and 294 private-only exclusions remain fixed. The original validator was NOT RUN; no pass or replacement equivalence is claimed. The old private candidate exceptions do not transfer. Strict whitespace checks apply to all public candidate paths without exclusions. Separate Git authorization remains required; no full AUTH-005, Lane C, production/release or scheduler acceptance is granted.
