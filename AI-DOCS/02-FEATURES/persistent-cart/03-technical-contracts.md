# Technical Contracts — Persistent Cart

## 1. Ownership

**Owns**
- Routes/screens: `/cart`; customer cart API.
- Source paths: `src/features/cart/**`, `server/src/features/cart/**`, `tests/integration/cart/**`.
- API endpoints: current cart, add/update/remove/clear.
- Entities/write authority: Cart, CartItem.
- Jobs/events: None.
- Configuration: maximum item quantity and cart line count.

**Must Not Touch**
- CAT product/variant/price records; ORD records; AUTH/UI/FND paths.

**Exposes**
| Contract ID | Type | Name | Consumers | Canonical Section |
|---|---|---|---|---|
| API-CART-001 | API | Current customer's cart CRUD | Cart/Product Details UI | §3 |
| READ-CART-001 | service | Lock and read checkout-ready customer cart | ORD | §4 |
| CMD-CART-001 | service | Clear exact cart version after order creation | ORD | §4 |

**Consumes**
| Contract ID | Owner Feature | Used By | Required Version/Behavior |
|---|---|---|---|
| AUTH-AUTH-001 | AUTH | all APIs | derive customer ID |
| READ-CAT-001 | CAT | add/read/readiness | current product/variant/price/availability |
| DB-FND-001, HTTP-FND-001 | FND | persistence/API | standard contracts |
| UI-UI-001–UI-UI-003 | UI | Cart UI | controls/states/customer shell |
| APP-FND-001 | FND | add-to-cart handler registration | one handler and visible unavailable/failure behavior |
| UI-CAT-001 | CAT | Product Details add intent | stable variantId/quantity payload |

## 2. Source Tree Contract

| Planned Path/File | Responsibility | Created By Task | Must Not Contain |
|---|---|---|---|
| `server/src/features/cart/**` | schema, repository, service, routes | CART-001, CART-002 | Catalog/order writes |
| `src/features/cart/**` | Cart page/components/API hooks | CART-003 | Checkout/payment logic |
| `tests/integration/cart/**` | persistence/isolation/integration evidence | CART-004 | Production data |

## 3. API Contracts

### API-CART-001 — Customer cart
| Field | Value |
|---|---|
| Base path | `/api/v1/cart` |
| Authentication | Customer session, with customer ID derived by AUTH-AUTH-001 |
| Permission | `cart:self:read-write` |
| Caching | `Cache-Control: no-store` |
| Mutation transport | Same-origin CSRF policy and `Content-Type: application/json`, including DELETE |

| Method and path (relative to base) | JSON body |
|---|---|
| `GET /` | None |
| `POST /items` | `{variantId, quantity, expectedCartVersion}` |
| `PATCH /items/:id` | `{quantity, expectedCartVersion}` |
| `DELETE /items/:id` | `{expectedCartVersion}` |
| `DELETE /` | `{expectedCartVersion}` |

IDs are canonical positive unsigned BIGINT decimal strings. Item paths use `cartItemId`.
Quantities are integers from 1 to 99. A cart can hold at most 100 distinct variants.
Requests reject query parameters and extra body fields.

Every mutation compares the numeric `expectedCartVersion` (1 through 4294967295)
to the current cart version before changing selections. Add merges a duplicate variant
and rejects a merged quantity above 99. Selection changes increment the version. An unchanged
quantity, a missing-item delete, and clearing an empty cart preserve the version. Price refresh
does not change the selection version. A stale version returns `CART_CONFLICT` even for DELETE.

Every successful operation returns HTTP 200 and the full cart. A first GET lazily creates
an empty cart at version 1. Money fields are safe integer minor units supplied by the server.
`totalMinor` includes retained unavailable lines at their current prices. An unavailable line
can be removed, and its presence prevents checkout readiness.

Success response:
```json
{"data":{"cartId":"1","version":4,"items":[{"cartItemId":"9","productId":"1","variantId":"7","color":"Black","size":"M","quantity":2,"currentUnitPriceMinor":320000,"isAvailable":true}],"totalMinor":640000}}
```

| Error Code | HTTP/Transport Status | Condition | Client Behavior |
|---|---:|---|---|
| `VARIANT_UNAVAILABLE` | 409 | Add/update targets unavailable variant | Refresh item/options |
| `CART_CONFLICT` | 409 | Stale concurrent version | Reload cart |
| `VALIDATION_FAILED` | 422 | Quantity/limit invalid | Show field/item error |
| `NOT_FOUND` | 404 | PATCH item is absent from the customer's cart | Reload cart |
| `CATALOG_UNAVAILABLE` | 503 | Catalog projection is missing or invalid | Show a retry action for the cart read |

Use HTTP-FND-001 for error envelopes. A missing or expired session returns 401 `AUTH_REQUIRED`. A
forbidden account scope or rejected mutation origin returns 403 `FORBIDDEN`. Non-JSON mutations
return 415 `UNSUPPORTED_MEDIA_TYPE`. Deleting an absent item uses the same no-op behavior for any ID outside
the customer's cart.

## 4. Data Contracts

### Cart and CartItem (`owner: CART`)
| Field | Type | Required | Default | Constraints | Index/Relationship |
|---|---|---|---|---|---|
| canonical fields | see glossary | yes | documented | one cart/customer; one item/variant | unique customer and cart+variant |
| carts.version | integer | yes | 1 | increments when selections change | conflict check |
| updatedAt | datetime UTC | yes | current UTC | server managed | optional freshness index |

Lifecycle: lazily create one cart, persist across sessions, mutate items, clear exact version after successful order.  
Concurrency/transaction rule: mutations lock/version the cart; READ-CART-001 locks cart/items inside ORD's transaction, and CMD-CART-001 clears only that locked/versioned cart.

### Checkout handoff for ORD

`createCartCheckoutService({database})` exposes these server-only methods.

- READ-CART-001: `readForCheckout(tx, {customerId, expectedCartVersion})` uses an existing active
  DB-FND-001 transaction-only handle; no pool handle/nested transaction. Inputs reject extra
  fields, noncanonical IDs and invalid versions. Lock the existing customer-owned cart and its
  bounded items FOR UPDATE; do not lazily create a cart for checkout. Missing/empty cart is
  CART_EMPTY, stale/exhausted version is CART_CONFLICT. Revalidate positive bounded quantities,
  unique variants/line count and current CAT data under CAT's product/variant shared locks.
  Missing/inactive/deleted variants are VARIANT_UNAVAILABLE; invalid provider data fails closed.
- Return a deeply frozen snapshot: cartId, numeric version, items and subtotalMinor/discountMinor/
  totalMinor. Items contain cartItemId/productId/productName/variantId/color/size/quantity,
  priceMinor/discountPercent/currentUnitPriceMinor. CAT alone calculates final unit prices.
  Exact integer sums use per-unit final prices multiplied by quantities; discountMinor is base
  subtotal minus final total. Reject unsafe JSON subtotal/total rather than rounding/truncating.
- CMD-CART-001: `clearForCheckout(tx, snapshot)` accepts only the original snapshot produced
  by this service instance on that same transaction. Cloned/forged/cross-transaction/replayed
  snapshots are CART_CONFLICT. It checks the locked cart's owner/ID/version, advances version
  once, and deletes only that cart's items. No new transaction or independent commit. The caller
  must insert its order/items/idempotency result before this command and must propagate failures.
  A rollback after clear restores the entire cart/version; a finished transaction cannot clear later.
- Selection version is not a price/quote fingerprint. ORD must compare its accepted quote against
  the fresh snapshot before order insertion; ORD owns QUOTE_CHANGED and idempotent order replay.
  Replaying an order must return its stored result, never clear a later replacement cart.
- Lock order: customer cart, its items, CAT products in ID order, CAT variants in ID order.
  The cart lock prevents another tab mutating rows during handoff. CAT locks prevent price,
  availability or soft-delete changes until outer commit/rollback. No stock field/write or
  reservation is introduced. Lock errors fail the transaction without blind retries.

Errors are server-domain CartError codes: CART_EMPTY, CART_CONFLICT, VARIANT_UNAVAILABLE,
VALIDATION_FAILED and CATALOG_UNAVAILABLE. ORD owns their eventual HTTP mapping; no new
public API transport contract is invented. Input/transaction misuse is rejected before writes.

## 5. Events and Background Jobs

None.

## 6. Shared UI Contracts

CAT owns and emits UI-CAT-001 from Product Details. CART-003 registers the handler through APP-FND-001, authenticates the user experience, calls API-CART-001, and returns pending/success/error state without editing CAT-owned files.

The action ID for the CAT-004 frontend baseline is `catalog-add-to-cart`; use the CAT-owned UI-CAT-001 definition for payload and states. The former dotted name is rejected by APP-FND-001. Fixture coverage and live integration remain required under CAT-DEC-014; this documentation amendment does not implement CART-003.

## 7. Permissions and Security

Customer ID is session-derived. No arbitrary customer/cart ID endpoint. API applies CSRF and never returns another customer's cart.

## 8. External Integrations

None.

## 9. Configuration and Secrets

Bound maximum line count and per-line quantity. No secret.

## 10. Error, Retry, and Recovery Behavior

Retry transient GET failures according to HTTP-FND-001. On a version conflict, reload the cart and let the customer decide whether to repeat the change. Disable automatic mutation retries, including DELETE. Unavailable items stay visible with a removal action.

## 11. Performance and Limits

Cart reads are bounded by maximum line count and batch-fetch CAT projections. Avoid N+1 catalog queries. Totals are server-calculated.

## 12. Contract Change Rule

Variant identity, persistence, version, current-price, or order handoff changes require CART/CAT/ORD coordination and integration evidence.

## 13. Assumptions and TODOs

None.

## 2026-12-23 — READ-CAT-001 consumer acknowledgement

The user delegated CART owner acknowledgement of the CAT-006 snapshot and checkout locking reads. See CAT technical contracts §4 for the owner definition. CART preserves its own transaction and validation responsibilities.
