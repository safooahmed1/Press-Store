# Decisions — Persistent Cart

## CART-DEC-001 — Persistent cart with current-price projection

- **Status:** `approved`
- **Date:** 2026-10-18
- **Decision:** Persist selected variant/quantity and cached current applicable price, but recalculate through CAT on cart reads and order creation; do not reserve/decrement stock.
- **Rationale:** Matches persistent-cart and no-numeric-stock requirements while preventing stale checkout.
- **Alternatives:** Guest/localStorage cart, locked prices, inventory reservation.
- **Consequences:** CAT must be available for readiness and ORD revalidates transactionally.
- **Affected contracts/tasks:** CART-001–CART-004; READ-CART-001; READ-CAT-001.

## CART-DEC-009 — Freeze the CART frontend contract and integration baseline

- **Status:** `approved`
- **Decision:** Use the current server behavior as the canonical API-CART-001 contract for CART-003. Section 3 defines the request bodies, selection version and recovery behavior. Section 4 records the existing ORD handoff.
- **Evidence:** Local backend closeouts `e0cff5a` and `42b2e99`. The approved CAT intent and checkout read contracts remain in their owner documents.
- **Baseline:** Start `feature/CART-integration` from `main` at `855cbe2`, which already contains the CART runtime. Branch `work/CART-frontend` from the contract freeze commit.
- **Closure condition:** FND owns the separate product-page action registration. CART-003 must verify first add from Product Details with that registration before task closeout.
