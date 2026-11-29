# AI-DOCS Maintenance Instructions

## Scope

These rules apply to every file under `AI-DOCS/` and supplement root `AGENTS.md`.

## Canonical Ownership

- Keep each fact in its owning document and reference it elsewhere.
- Keep requirement, feature, task, contract, permission, entity, and branch IDs stable.
- Never redefine an API, entity, event, permission, or shared component in a consumer document.
- Never remove historical decisions, change-log entries, commits, or verification evidence; supersede or append.
- Treat `backend-track.md` and `frontend-track.md` as navigation views only. Feature contracts, acceptance criteria, and backlogs remain canonical; do not copy API shapes into either track.
- For AUTH and later planned features, keep every implementation task in exactly one `BE`, `FE`, or `INT` lane. BE and FE must not own the same writable source path.

## Status Integrity

- Planned documents are not implementation evidence.
- Mark a task `done` only after passing verification and creating its completion commit.
- Mark a feature `merge-ready` only after every task and full feature verification pass.
- Mark a feature `complete` only after the documented merge and post-merge gate succeeds.
- Keep failures, skipped checks, limitations, and blockers visible.

## Change Procedure

1. Update the owner document first.
2. Update requirement and interface registries.
3. Update all named consumers in the same approved change.
4. If a frozen API contract changes, pause affected lanes and update FE fixtures plus both lane references before integration.
5. Run `python3 /home/safooahmed/.codex/skills/prd-to-ai-project/scripts/validate_project_docs.py .`.
6. Record the change and observed evidence.

## Language and Format

- Preserve English filenames, required headings, IDs, statuses, branches, and code symbols.
- Write explanatory content in English, matching the PRD language.
- Keep tables parseable and use `None.` instead of deleting non-applicable headings.

## Approved public-candidate documentation exception — 2026-11-30

**APPROVED EXCEPTION — ORIGINAL VALIDATOR NOT RUN**

The user explicitly approved a one-time exception to Change Procedure item 5 for the public-safe SEC-01/SEC-02/SEC-03 candidate on codex/security-publication. The approved pre-exception candidate has 68 paths and manifest SHA-256 802b38dbcce693b04bc8ebccfae7ba537b5177331120dcd53b2d421252c70373, based on 9e1a283ee51ef325ea9a8b390c105faa4e4960f3 with source fingerprint def302f2d42b13df552b0f81162bf760cc30f7b9beb337bbcbfd2b49d0a73e17.

Only the exception-related policy, decision/report/receipt and regenerated inventory changes enumerated in 03-DELIVERY/security-publication/exception-approval.json may extend that frozen candidate. Recheck the final manifest and exact path/hash delta before any separately authorized Git action. All 263 implementation hashes, 24 prerequisite overlay files and 294 private-only exclusions remain fixed. Strict whitespace checks cover every candidate path; no private 13-file whitespace exception is inherited.

The authentic validator remains unavailable and NOT RUN. This is an explicit candidate-specific exception, not a validator pass or equivalent replacement. The portable validator-location proposal is not adopted by this approval. The original requirement remains applicable outside this narrow exception.

This decision permits preparation for local checkpoint creation and baseline-only Back-end integration gates; it does not authorize staging, commits, merges, pushes, deployment, database operations or scheduler activation in the present task. Preserve the private checkpoint and existing worktrees. Full AUTH-005, Lane C, task/feature completion, production and release validation gates remain open. Any other content/scope change requires fresh review and approval.
