# Decisions — Admin Dashboard

## ADM-DEC-001 — Operational projections only

- **Status:** `approved`
- **Date:** 2026-10-18
- **Decision:** Compose bounded current counts/recent/attention data from owner contracts; add no analytics store, revenue logic, or charts.
- **Rationale:** Matches the explicitly lightweight dashboard and non-goals.
- **Alternatives:** Direct cross-table dashboard queries or analytics pipeline.
- **Consequences:** Dashboard availability depends on frozen owner projections and remains intentionally small.
- **Affected contracts/tasks:** ADM-001–ADM-003; API-ADM-001; NAV-ADM-001.

## ADM-DEC-005 — Protected admin landing for the AUTH handoff

- **Status:** Approved by the user.
- **Decision:** AUTH-005 may compose a limited ADM-owned `/admin` route on the AUTH integration branch before ADM-001. The route verifies the admin session through API-AUTH-002, exposes logout, and provides sign-in recovery after an expired or missing session. It serves no dashboard data.
- **Ownership:** ADM owns the route manifest and landing component. AUTH owns its API client and session hooks. ADM-001 and ADM-005 retain ownership of admin navigation and dashboard delivery and will extend or replace the landing through the existing route.
