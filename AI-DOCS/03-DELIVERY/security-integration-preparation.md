# Public-safe security publication preparation

Status: candidate preparation only; no commit or push. The publication branch begins at the approved public baseline and does not inherit the private security checkpoint.

Accepted SEC-01/SEC-02/SEC-03 source and tests are byte-identical to the accepted263-file manifest. Canonical owner contracts and the SEC-02 manual reconciliation and SEC-03 cleanup runbooks are included. Host-specific evidence and private staging receipts are not included.

The fresh path/hash inventory,294 excluded private paths, source parity, public attestation, offline results, independent review and validator-exception proposal are under security-publication/. Old354/360-path approvals and the raw13-file whitespace exception bind only the private candidate; they are not applied here.

The original documentation validator is unavailable and NOT RUN. A bounded candidate-specific exception requires separate explicit approval. No requirement is waived or amended in this preparation. No database run, scheduler activation, commit, push, deployment, full AUTH-005/Lane C closure or production acceptance is granted.

After publication-content and exception approval, any future checkpoint must be created from this baseline branch. A follow-up deletion on the private checkpoint would still disclose ancestor history. Any future push must use an explicit public-branch-to-remote-Back-end refspec; never push private branches or all tags/refs. Existing private branches and worktrees remain intact.

## Current approved exception — 2026-11-30

**APPROVED EXCEPTION — ORIGINAL VALIDATOR NOT RUN**

The user explicitly approved the candidate-specific exception for the 68-path public-safe candidate with manifest SHA-256 802b38dbcce693b04bc8ebccfae7ba537b5177331120dcd53b2d421252c70373. The frozen manifest and exact approval/delta are in the public security-publication package. Earlier statements that this exception was proposed or pending describe the prior review stage and are superseded only for this approved missing-validator gate.

This approval allows only exception-related public-safe policy/decision/report/receipt and inventory updates. All 263 implementation hashes, 24 overlay hashes and 294 private-only exclusions remain fixed. The original validator was NOT RUN; no pass or replacement equivalence is claimed. The old private candidate exceptions do not transfer. Strict whitespace checks apply to all public candidate paths without exclusions. Separate Git authorization remains required; no full AUTH-005, Lane C, production/release or scheduler acceptance is granted.

## Proposed exact staging and local integration procedure — not executed

After separate Git authorization, recheck the final candidate manifest digest from the handoff, branch codex/security-publication, exact baseline HEAD, empty index, source parity and private exclusions. Generate a NUL-delimited file containing only the final manifest's relative paths in a temporary location outside the worktree; set PUBLIC_PATHS_FILE to that file. The path list must include the manifest itself and no ignored/generated artifacts. No force-add exceptions are needed.

```sh
git --literal-pathspecs add --pathspec-from-file="$PUBLIC_PATHS_FILE" --pathspec-file-nul
git diff --cached --check
```

Compare the staged path set and every staged blob SHA-256 with the final manifest, using the approved handoff digest for the manifest's own blob. Stop on any mismatch. Proposed local checkpoint subject:

```text
chore(security): checkpoint public-safe SEC-01 SEC-02 SEC-03 remediations
```

After separate checkpoint authorization, create one commit from this branch and record its tree hash and exact committed inventory. Verify its parent is the public baseline and that the private checkpoint is not an ancestor. In a separately approved clean isolated checkout created from the public baseline, prove integration with:

```sh
git -C "$PUBLIC_INTEGRATION_ROOT" merge --ff-only codex/security-publication
```

Verify tree equality and strict committed-diff checks across every approved path. Preserve all existing worktrees and refs. The existing local Back-end branch contains the private checkpoint and cannot fast-forward to this sibling candidate: do not merge into it, reset it or import its history. Any eventual update to the existing remote Back-end must use the public publication branch as source after separate remote/publication approval and a fresh baseline check. No push is authorized by this exception task.
