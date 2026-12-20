# Technical Contracts — Catalog and Discovery

## 1. Ownership

**Owns**
- Routes/screens: `/products`, `/products/:id`, `/admin/products`, `/admin/categories`, `/admin/brands` and forms.
- Source paths: `src/features/catalog/**`, `server/src/features/catalog/**`, `tests/integration/catalog/**`.
- API endpoints: public/admin products, categories, brands.
- Entities/write authority: Product, ProductImage, ProductVariant, Category, Brand.
- Jobs/events: None.
- Configuration: image count/dimensions, filter/page bounds.

**Must Not Touch**
- Homepage hero/banner records; carts/orders; FND storage internals; AUTH/UI paths.

**Exposes**
| Contract ID | Type | Name | Consumers | Canonical Section |
|---|---|---|---|---|
| API-CAT-001 | API | Public catalog list/detail/classifications | Shop, HOME | §3 |
| API-CAT-002 | API | Admin catalog CRUD | catalog admin UI | §3 |
| READ-CAT-001 | service | Current product/variant/price/availability | CART, ORD | §4 |
| READ-CAT-002 | service | Category and curated product projections | HOME | §4 |
| CMD-CAT-001 | service | Set Best Seller/New Arrival flags under max-8 rule | HOME | §4 |
| READ-CAT-003 | service | Active/admin product count projection | ADM | §4 |
| UI-CAT-001 | UI intent | Add selected available variant to cart | CART | §6 |

**Consumes**
| Contract ID | Owner Feature | Used By | Required Version/Behavior |
|---|---|---|---|
| DB-FND-001 | FND | repositories/migrations | transactions/parameterized access |
| STO-FND-001 | FND | product/category images | validated put/delete/url |
| AUTH-AUTH-002 | AUTH | admin routes | fixed admin guard |
| UI-UI-001, UI-UI-002, UI-UI-004 | UI | public/admin UI | shared controls/states/layout |

## 2. Source Tree Contract

| Planned Path/File | Responsibility | Created By Task | Must Not Contain |
|---|---|---|---|
| `server/src/features/catalog/migrations/**` | catalog schema/indexes | CAT-001 | Cart/order/home tables |
| `server/src/features/catalog/{repositories,services}/**` | money, availability, CRUD/filter logic | CAT-001–CAT-003 | Checkout/order writes |
| `server/src/features/catalog/routes/**` | public/admin REST adapters | CAT-002, CAT-003 | Auth implementation |
| `src/features/catalog/shop/**`, `product/**` | public pages/components | CAT-004 | Cart persistence logic |
| `src/features/catalog/admin/**` | admin lists/forms | CAT-005 | Shared admin shell |
| `tests/integration/catalog/**` | catalog evidence | CAT-006 | Other feature table writes |

## 3. API Contracts

### API-CAT-001 — Public catalog
| Field | Value |
|---|---|
| Method and path | `GET /api/v1/products`, `GET /products/:id`, `GET /categories`, `GET /brands` |
| Authentication | None |
| Permission | `catalog:read` |
| Idempotency | Safe reads; bounded pagination |

Request:
```json
{"query":{"categoryId":"?","brandId":"?","minPriceMinor":"?","maxPriceMinor":"?","size":"?","color":"?","page":1,"pageSize":24}}
```

Success response:
```json
{"data":{"items":[{"productId":"1","name":"Jacket","priceMinor":400000,"discountPercent":20,"finalPriceMinor":320000,"mainImageUrl":"/uploads/x","availableVariants":[{"variantId":"7","color":"Black","size":"M"}]}]},"meta":{"page":1,"pageSize":24,"total":1}}
```

| Error Code | HTTP/Transport Status | Condition | Client Behavior |
|---|---:|---|---|
| `VALIDATION_FAILED` | 422 | Invalid filter/range | Mark/reset invalid filter |
| `PRODUCT_NOT_FOUND` | 404 | Deleted/missing product | Show not-found action |

#### CAT-004 public-read baseline — initial FE freeze

The following describes the public implementation present at `main` baseline `6e5cbbf` and the documented CAT-002 surface on `origin/Back-end`. It is frozen for CAT-004 fixture-backed frontend work under CAT-DEC-014; it is not full feature or live consumer integration acceptance.

| Path | Success `data` | Query |
|---|---|---|
| `GET /api/v1/products` | `items` of the summary shown above, with pagination `meta` | `categoryId`, `brandId`, `minPriceMinor`, `maxPriceMinor`, `size`, `color`, `page`, `pageSize` only |
| `GET /api/v1/products/:id` | Summary plus `description`, `category: {categoryId, name}`, `brand: {brandId, name}` and ordered `images: [{role, order, imageUrl}]` | None |
| `GET /api/v1/categories` | `items: [{categoryId, name, imageUrl}]`, with pagination `meta` | `page`, `pageSize` only |
| `GET /api/v1/brands` | `items: [{brandId, name}]`, with pagination `meta` | `page`, `pageSize` only |

- Pagination and presentation bounds are A-011. IDs are canonical positive unsigned BIGINT decimal strings; money amounts are safe integer EGP minor units; `discountPercent` is a JSON number. Images are ordered by slot, with slot zero `main` and later slots `additional`.
- Price minimum and maximum are inclusive nonnegative integer minor-unit bounds on the final discounted unit price. The existing implementation uses exact half-up unit rounding; the user approved this interpretation for the proposed frontend baseline. All filters combine with AND, and color and size must match the same active variant.
- Only active variants are returned. Nondeleted products without active variants remain browseable when variant filters are absent. A valid empty or out-of-range page returns 200 with an empty `items` array and matching total. Deleted products return 404 `PRODUCT_NOT_FOUND`; malformed IDs or invalid, duplicate, unsupported, or inconsistent query parameters return 422 `VALIDATION_FAILED`.
- Success uses the HTTP-FND-001 `{data, meta?}` envelope; errors use `{error: {code, message, requestId, fieldErrors?}}`. Public routes return `Cache-Control: no-store`. The observed source comparison and synthetic checks do not establish live database or browser integration.

### API-CAT-002 — Admin catalog CRUD
| Field | Value |
|---|---|
| Method and path | CRUD `/api/v1/admin/products`, `/categories`, `/brands`; multipart where images change |
| Authentication | Admin session |
| Permission | `admin:catalog:manage` |
| Idempotency | Resource update uses version/updatedAt conflict check |

Request:
```json
{"name":"Jacket","brandId":"2","categoryId":"3","description":"...","priceMinor":400000,"discountPercent":20,"variants":[{"color":"Black","size":"M","isAvailable":true}],"bestSeller":false,"newArrival":true}
```

Success response:
```json
{"data":{"productId":"1","updatedAt":"ISO-8601"}}
```

| Error Code | HTTP/Transport Status | Condition | Client Behavior |
|---|---:|---|---|
| `IMAGE_LIMIT_EXCEEDED` | 422 | Main/additional image rule fails | Show image-field error |
| `DUPLICATE_VARIANT` | 422 | Repeated color/size pair | Mark variants |
| `RESOURCE_IN_USE` | 409 | Referenced category/brand delete | Explain reassignment required |
| `EDIT_CONFLICT` | 409 | Stale admin edit | Reload and reconcile |

## 4. Data Contracts

### Product, ProductImage, ProductVariant, Category, Brand (`owner: CAT`)
| Field | Type | Required | Default | Constraints | Index/Relationship |
|---|---|---|---|---|---|
| canonical fields | see glossary | yes/conditional | documented | no float money; unique variant pair | catalog filter indexes/FKs |
| productImages.role/order | enum/int | yes | additional/order | exactly one main; maximum three additional | product FK/order index |
| products.deletedAt | datetime UTC | no | null | non-null hides from purchase | public query index |
| products.version | integer | yes | 1 | increment on admin update | conflict check |

Lifecycle: product delete is soft/removal from public purchase; classification delete is rejected while referenced; unavailable variants remain addressable for historical snapshots but are not purchasable.  
Concurrency/transaction rule: product plus images/variants commits atomically; file writes compensate on rollback; CMD-CAT-001 locks/counts before setting at most eight flags of each type.

READ-CAT-003 returns one bounded count from the canonical Product store, with its active/admin interpretation named in the response contract and no product rows.

## 5. Events and Background Jobs

None.

## 6. Shared UI Contracts

| Contract ID | Component | Props/Input | States | Consumers | Accessibility |
|---|---|---|---|---|---|
| UI-CAT-001 | `catalog-add-to-cart` intent | `{ variantId, quantity }` emitted only after a valid color/size selection | unavailable handler, pending, success, validation/error | CART registers the handler through APP-FND-001 | Product Details keeps focus, announces result, and links to login/cart recovery |

The frozen intent uses the APP-FND-001 lowercase kebab-case rule. `variantId` is the selected active variant's canonical decimal string; `quantity` is an integer from 1 to 99, matching the existing CART-001 implementation and user-approved CART-DEC-002 on `origin/Back-end`. CART owns payload and cart validation; CAT must not implement cart persistence. This corrects the previous dotted name, which the FND registry rejects. Live consumer integration remains subject to CAT-DEC-014.

## 7. Permissions and Security

Public DTOs exclude storage internals/deleted rows. Admin mutation applies AUTH-AUTH-002, CSRF, validation, safe uploads, and version conflicts.

## 8. External Integrations

STO-FND-001 only. CAT stores returned relative paths and coordinates compensation/deletion after a successful replacement transaction.

## 9. Configuration and Secrets

Public page-size maximum, image count (1 main + 0–3 additional), image validation limits, and allowed image types. No feature secret.

## 10. Error, Retry, and Recovery Behavior

Safe reads can retry through React Query. Mutations never automatically retry ambiguous file/database writes. Stale edits conflict. Removed variants return `VARIANT_UNAVAILABLE` through READ-CAT-001 consumers.

## 11. Performance and Limits

Default page 24, maximum 48. Indexed category/brand/price and variant color/size filters. List DTOs omit descriptions/additional gallery unless needed. Images use responsive sizes and lazy loading below fold.

## 12. Contract Change Rule

Money, availability, variant identity, flags, image limits, or public DTO changes require CAT approval, CART/HOME/ORD consumer updates, integration tests, and user approval when business behavior changes.

## 13. Assumptions and TODOs

A-021 records a `/shop` to `/products` compatibility redirect for the existing customer navbar. The canonical Shop route remains `/products`.
