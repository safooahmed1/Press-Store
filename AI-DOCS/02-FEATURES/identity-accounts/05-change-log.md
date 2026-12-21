# Change Log — Identity and Accounts

### 2026-10-31 — AUTH-004 frontend authentication screens

- Added feature-manifest routes for customer login, registration, Account, and separate admin login. The feature-owned API adapter targets the frozen real endpoints; fixture adapters live only under AUTH tests.
- Added Egyptian `01xxxxxxxxx`/`+201xxxxxxxxx` client normalization, safe canonical error handling, React Query session/mutation state, pending submit protection, focused validation, safe account unauthorized recovery, and customer logout cache clearing.
- Used the existing editorial Press Store tokens and primitives without changing shared UI or server code. Browser DOM QA recorded no horizontal overflow at 375, 768, and 1440px; the 375px mobile composition covers the constrained equivalent of a zoomed tablet layout.
- AUTH-004 is done as fixture-only FE work and `WS-AUTH-FE` is `ready-for-integration`; AUTH remains open until the real backend and AUTH-005 security gate pass.

### 2026-12-21 — AUTH-004 integration review

- Corrected the registration test to select the first field message when multiple validation alerts are present. Set test-only React Query garbage collection to zero and use the JSDOM canvas stub pattern. No production behavior changed.

### 2026-12-21 — AUTH-004 password policy reconciliation

Customer registration and customer/admin sign-in now validate the approved AUTH-DEC-003 Unicode password bounds and submit valid passwords unchanged. Registration explains the length rule through the existing accessible field hint. Fixture errors use the validation envelope, and registration and session fixtures return only the documented account fields. The user authorized the frontend correction. Planned local subject `fix(AUTH-004): align forms and fixtures with password policy`. Browser and component verification used fixtures.
