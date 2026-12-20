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
| Method and path | `/api/v1/admin/{products,categories,brands}`: collection `GET` list, `POST` create; item `/:id` `GET` detail, `PUT` update, `DELETE` remove |
| Authentication | Admin session |
| Permission | `admin:catalog:manage` |
| Idempotency | Resource update/delete uses version conflict check; ambiguous mutations are never auto-retried |

Request (product create/update fields; image changes use multipart):
```json
{"name":"Jacket","brandId":"2","categoryId":"3","description":"...","priceMinor":400000,"discountPercent":20,"variants":[{"color":"Black","size":"M","isAvailable":true}],"bestSeller":false,"newArrival":true}
```

Success response (product create/update):
```json
{"data":{"productId":"1","version":"1","updatedAt":"ISO-8601","cleanupPending":false}}
```

| Error Code | HTTP/Transport Status | Condition | Client Behavior |
|---|---:|---|---|
| `IMAGE_LIMIT_EXCEEDED` | 422 | Main/additional image rule fails | Show image-field error |
| `DUPLICATE_VARIANT` | 422 | Repeated color/size pair | Mark variants |
| `RESOURCE_IN_USE` | 409 | Referenced category/brand delete | Explain reassignment required |
| `EDIT_CONFLICT` | 409 | Stale admin edit | Reload and reconcile |

#### CAT-005 admin frontend baseline — frozen for fixture-backed work

The following freezes the admin implementation present on `work/CAT-frontend` baseline `f84a151` (server admin code introduced with `6e5cbbf`; multipart, admin service/input and catalog-input match accepted CAT-003 checkpoint `a6603ca`, while later curation-revision/guard-placement/image-preservation amendments and an internal product-count helper do not change the request/response shapes below). It is frozen for CAT-005 fixture-backed frontend work under CAT-DEC-015; it is not live integration or feature acceptance.

**Transport, authorization, and envelopes**

- All admin paths are below `/api/v1/admin`: `/products`, `/categories`, `/brands`; collections support `GET` list and `POST` create, items `/:id` support `GET` detail, `PUT` update, and `DELETE` remove. There is no `PATCH` flag endpoint.
- Every admin path requires an admin session. Missing/expired session returns 401 `AUTH_REQUIRED`; a valid customer session returns 403 `FORBIDDEN`. Mutations (`POST`, `PUT`, `DELETE`) also enforce the same-origin `Origin` boundary (configured app origin in production) and reject `Sec-Fetch-Site: cross-site` with 403 `FORBIDDEN` before multipart parsing. The browser `apiClient` with same-origin credentials satisfies this; no separate CSRF header is part of the contract.
- All admin resource responses are `Cache-Control: no-store` and never set or clear auth cookies. Success uses HTTP-FND-001 `{data, meta?}`; errors use `{error:{code,message,requestId,fieldErrors?}}`.
- Route-validator failures may include `fieldErrors` (for example invalid `:id`, pagination, or unsupported query fields). CAT body/domain errors currently expose only safe `code`/`message`; the frontend must map them to the relevant form area and must not assume a field-specific error map is present.
- Create/update/delete requests use `application/json` (body limit 64 KiB) or `multipart/form-data` (protocol below); other media return 415 `UNSUPPORTED_MEDIA_TYPE`. Malformed JSON returns 400 `VALIDATION_FAILED`; oversized JSON bodies return 413 `PAYLOAD_TOO_LARGE`. Unknown paths/methods are not part of the catalog admin surface.
- Identifiers (`productId`, `categoryId`, `brandId`, `variantId`, `imageId`) and `version` are canonical positive unsigned decimal strings. Money is safe integer EGP minor units in JSON. `discountPercent` is a JSON number in response DTOs. Timestamps are ISO-8601 UTC strings. `cleanupPending` is a boolean signalling post-commit obsolete-file cleanup failure; the mutation is still committed and must not be automatically retried.

**Pagination**

- `GET` list endpoints accept only `page` and `pageSize`: default `1`/`24`, bounds `1..100000`/`1..48`, ascending resource ID order. A valid out-of-range page returns 200 with an empty `items` array and matching `total` in `meta:{page,pageSize,total}`.
- Invalid, duplicate, nested, or unsupported query parameters return 422 `VALIDATION_FAILED`. Detail, create, update, and delete reject query parameters with 422 `VALIDATION_FAILED`.

**Multipart upload protocol**

| Rule | Frozen behavior |
|---|---|
| Form parts | `multipart/form-data`; exactly one text field named `data` containing the JSON body; image files use part name `images` |
| Counts | Product create: 1–4 `images` parts (first is main, remaining additional). Product update: 0–4 files, only via `images` manifest. Category create: exactly 1 file. Category update: 0 or 1 replacement file. Brands: 0 files. |
| Upload index | `uploadIndex` on product update is the zero-based position of the `images` part among file parts, not the field order among other parts |
| Limits | Maximum 4 files, 1 field, 6 parts, 64 KiB `data` field, 5 MiB per file (exactly 5 MiB accepted; larger returns 413 `PAYLOAD_TOO_LARGE`), 4×5 MiB+128 KiB total multipart body. Exceeding the parser's file/field/part limits (for example 5 files, 2 fields, or 7 parts) returns 422 `VALIDATION_FAILED`. |
| Names and files | File parts require a filename of at most 255 characters without `/` or `\`; unknown file/field names, duplicate or malformed fields/parts, and malformed framing return 422 `VALIDATION_FAILED` |
| Image validation | STO-FND-001 accepts JPEG/PNG/WebP whose filename extension and part MIME type match the decoded format, up to 8000×8000 and 40 MP, rejects animated/multipage images, and re-encodes accepted files. Invalid files return 422 `INVALID_IMAGE`, `UNSUPPORTED_IMAGE_TYPE`, `ANIMATED_IMAGE_NOT_ALLOWED`, `IMAGE_DIMENSIONS_EXCEEDED`, or `IMAGE_TOO_LARGE` |
| Attachment-count and manifest errors | Product create with 0 files, product update `images` outside 1–4 entries, category create with 0 or >1 files, category update with >1 file, or any brand upload within the four-file parser bound returns 422 `IMAGE_LIMIT_EXCEEDED`. More than four files returns 422 `VALIDATION_FAILED` from the parser. Product update with uploads but no `images` manifest, a malformed/duplicate manifest entry, an `uploadIndex` not matching an uploaded file, an upload not referenced exactly once, or an `imageId` not owned by the product returns 422 `VALIDATION_FAILED`. |

**Products**

`GET /api/v1/admin/products` items have this shape; only nondeleted products are included and `availableVariants` contains active variants ordered by variant ID:

```json
{"productId":"1","name":"Jacket","categoryId":"3","brandId":"2","brand":{"brandId":"2","name":"Press"},"category":{"categoryId":"3","name":"Clothing"},"priceMinor":400000,"discountPercent":20,"finalPriceMinor":320000,"bestSeller":false,"newArrival":true,"version":"1","updatedAt":"2026-12-20T00:00:00.000Z","mainImageUrl":"/uploads/x","availableVariants":[{"variantId":"7","color":"Black","size":"M"}]}
```

`GET /api/v1/admin/products/:id` returns the common product fields plus `description`, ordered `images`, and all retained `variants` ordered by variant ID (including unavailable ones); detail omits the list-only `mainImageUrl` and `availableVariants`. Deleted/missing products return 404 `PRODUCT_NOT_FOUND`.

```json
{"productId":"1","name":"Jacket","categoryId":"3","brandId":"2","brand":{"brandId":"2","name":"Press"},"category":{"categoryId":"3","name":"Clothing"},"priceMinor":400000,"discountPercent":20,"finalPriceMinor":320000,"bestSeller":false,"newArrival":true,"version":"1","updatedAt":"2026-12-20T00:00:00.000Z","description":"Cotton jacket","images":[{"imageId":"9","role":"main","order":0,"imageUrl":"/uploads/x"}],"variants":[{"variantId":"7","color":"Black","size":"M","isAvailable":true}]}
```

| Operation | Request | Success `data` | Errors and notable behavior |
|---|---|---|---|
| `POST /api/v1/admin/products` | Multipart `data` with required `name`, `description`, `categoryId`, `brandId`, `priceMinor`, `variants`; optional `discountPercent` (default 0), `bestSeller`/`newArrival` (default `false`); plus 1–4 `images` files. `version`/`images` JSON fields are rejected. | 201 `{productId,version,updatedAt,cleanupPending}`; new `version` is `"1"`. | `IMAGE_LIMIT_EXCEEDED`, `DUPLICATE_VARIANT`, `VALIDATION_FAILED` 422; `CURATION_LIMIT_EXCEEDED` 409; invalid image codes 422. |
| `PUT /api/v1/admin/products/:id` | JSON with the same product fields plus required `version`, and optionally an `images` manifest containing only existing owned `{imageId}` entries; or multipart `data` with the same fields, `version`, optional `images` manifest, and matching `images` files. `images` is an ordered 1–4 item array with each entry containing exactly one of `{imageId}` (owned gallery image) or `{uploadIndex}` (zero-based position among uploaded files), no duplicate entries, and every uploaded file referenced exactly once. Omit `images` to preserve gallery; then uploads are forbidden. | 200 `{productId,version,updatedAt,cleanupPending}` with incremented version. | `PRODUCT_NOT_FOUND` 404; `EDIT_CONFLICT` 409 for stale `version`; `CURATION_LIMIT_EXCEEDED` 409; `IMAGE_LIMIT_EXCEEDED`/`DUPLICATE_VARIANT`/`VALIDATION_FAILED`/image codes 422. When `images` is provided it replaces the ordered gallery with the submitted entries; existing images omitted from it are removed and their files cleaned up after commit. |
| `DELETE /api/v1/admin/products/:id` | JSON `{version}`. | 200 `{cleanupPending}`. | `PRODUCT_NOT_FOUND` 404; `EDIT_CONFLICT` 409. Soft-removes from admin/public reads and marks all variants unavailable while retaining product/image/variant history and files; referenced classifications remain in use. |

Variants are explicit desired pairs. Omitting an existing pair makes it unavailable, not deleted; re-adding the same canonical color/size pair restores its stable `variantId`, while changing color or size creates a new pair. A product may have zero variants (browseable without purchasable options). Each active `bestSeller` and `newArrival` flag is capped at eight products; create/update that would exceed the cap returns 409 `CURATION_LIMIT_EXCEEDED` without committing the product change.

**Categories**

`category` list items and detail use `{categoryId,name,version,updatedAt,imageUrl}`; list returns `data.items` plus pagination `meta`. Missing detail returns 404 `CATEGORY_NOT_FOUND`.

| Operation | Request | Success `data` | Errors and notable behavior |
|---|---|---|---|
| `POST /api/v1/admin/categories` | Multipart `data: {name}` plus exactly one `images` file. | 201 `{categoryId,name,version,updatedAt,imageUrl,cleanupPending}` (`version` `"1"`). | Duplicate/DB-constraint name maps to 409 `NAME_UNAVAILABLE`; missing image or extra image within parser bound returns 422 `IMAGE_LIMIT_EXCEEDED`; invalid name/field or parser violations return 422 `VALIDATION_FAILED`. |
| `PUT /api/v1/admin/categories/:id` | JSON `{name,version}`, or multipart `data:{name,version}` plus 0–1 replacement image. | 200 `{categoryId,name,version,updatedAt,imageUrl,cleanupPending}`. | `CATEGORY_NOT_FOUND` 404; `EDIT_CONFLICT` 409; `NAME_UNAVAILABLE` 409; `IMAGE_LIMIT_EXCEEDED`/`VALIDATION_FAILED` 422. Omitting upload preserves current image; replacement removes old file after commit. |
| `DELETE /api/v1/admin/categories/:id` | JSON `{version}`. | 200 `{cleanupPending}`. | `CATEGORY_NOT_FOUND` 404; `EDIT_CONFLICT` 409; `RESOURCE_IN_USE` 409 if referenced by any product, including soft-deleted products (reassign products first). |

**Brands**

`brand` list items and detail use `{brandId,name,version,updatedAt}`; no image URL. List returns `data.items` plus pagination `meta`. Missing detail returns 404 `BRAND_NOT_FOUND`.

| Operation | Request | Success `data` | Errors and notable behavior |
|---|---|---|---|
| `POST /api/v1/admin/brands` | JSON `{name}`. | 201 `{brandId,name,version,updatedAt,cleanupPending}` (`version` `"1"`). | Duplicate/DB-constraint name maps to 409 `NAME_UNAVAILABLE`; uploads within parser bound return 422 `IMAGE_LIMIT_EXCEEDED` (more than four files/parser violation 422 `VALIDATION_FAILED`); invalid fields 422 `VALIDATION_FAILED`. |
| `PUT /api/v1/admin/brands/:id` | JSON `{name,version}`. | 200 `{brandId,name,version,updatedAt,cleanupPending}`. | `BRAND_NOT_FOUND` 404; `EDIT_CONFLICT` 409; `NAME_UNAVAILABLE` 409; uploads within parser bound `IMAGE_LIMIT_EXCEEDED` (more than four files/parser violation `VALIDATION_FAILED`); invalid fields 422. |
| `DELETE /api/v1/admin/brands/:id` | JSON `{version}`. | 200 `{cleanupPending}`. | `BRAND_NOT_FOUND` 404; `EDIT_CONFLICT` 409; `RESOURCE_IN_USE` 409 if referenced by any product, including soft-deleted products. |

**Field and boundary rules**

- Product `name` and classification `name` are trimmed well-formed nonempty strings up to 255 characters; product `description` is required, trimmed, 1–10000 characters; variant `color`/`size` are trimmed nonempty strings up to 100 characters, compared exactly (no case folding). Control characters are rejected. Unknown fields such as `quantity`, `stock`, actor IDs, or filesystem paths return 422 `VALIDATION_FAILED`.
- `priceMinor` is a positive safe integer (minimum 1) up to `Number.MAX_SAFE_INTEGER`; `discountPercent` is 0–100 with at most two decimal places (JSON number or canonical decimal string accepted), stored to two decimals. Final unit price uses the CAT-DEC-003 half-up calculation, including 0%/100% discounts. `variants` is required, at most 1000 entries; duplicate trimmed color/size pairs return 422 `DUPLICATE_VARIANT`; omitted `isAvailable` defaults to `true`, any nonboolean value returns 422 `VALIDATION_FAILED`.
- `bestSeller` and `newArrival` default to `false` when omitted and must be booleans when present. `categoryId` and `brandId` must reference existing rows; missing/deleted/invalid references return 422 `VALIDATION_FAILED` for product writes. Classification names are unique (binary/case-sensitive collation after trimming); duplicate names return 409 `NAME_UNAVAILABLE`.
- Edit/delete requests must send the latest returned `version` string. A stale version returns 409 `EDIT_CONFLICT`; the frontend must reload and reconcile rather than silently resubmit. For mutations, never automatically retry ambiguous network/5xx failures; safe reads may retry per HTTP-FND-001/React Query policy.
- Product deletion is soft removal; classification deletion is physical and rejected while referenced. Admin list/detail DTOs exclude storage paths, passwords, sessions, and deleted rows.

**Frozen error behavior**

| Error Code | HTTP Status | Condition | Client Behavior |
|---|---:|---|---|
| `AUTH_REQUIRED` | 401 | Missing/expired admin session | Send user to admin login or show signed-out recovery |
| `FORBIDDEN` | 403 | Valid customer session or invalid mutation origin | Show unauthorized state; do not retry |
| `VALIDATION_FAILED` | 400/422 | Malformed JSON, invalid/unsupported fields, IDs, queries, references, or image form protocol | Show validation and preserve user input; reset invalid filter/query |
| `PRODUCT_NOT_FOUND`, `CATEGORY_NOT_FOUND`, `BRAND_NOT_FOUND` | 404 | Missing/deleted resource | Show not-found action and return to list |
| `IMAGE_LIMIT_EXCEEDED` | 422 | Image count/rule fails within parser bounds or attachments on image-less operations | Show image-field error |
| `DUPLICATE_VARIANT` | 422 | Repeated trimmed color/size pair | Mark variants |
| `INVALID_IMAGE`, `UNSUPPORTED_IMAGE_TYPE`, `ANIMATED_IMAGE_NOT_ALLOWED`, `IMAGE_DIMENSIONS_EXCEEDED`, `IMAGE_TOO_LARGE` | 422 | STO-FND-001 image validation failure | Show image-field error |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Body is neither JSON nor multipart form data | Treat as client/programming error |
| `PAYLOAD_TOO_LARGE` | 413 | JSON/multipart/file size exceeds bounds | Show size/image error |
| `STORAGE_UNAVAILABLE` | 503 | Image storage is not available in the runtime | Show temporary storage error; do not auto-retry mutation |
| `EDIT_CONFLICT` | 409 | Stale version on edit/delete | Reload resource and reconcile; no automatic retry |
| `RESOURCE_IN_USE` | 409 | Category/brand delete while referenced | Explain reassignment is required |
| `NAME_UNAVAILABLE` | 409 | Duplicate classification name | Show name-field conflict |
| `CURATION_LIMIT_EXCEEDED` | 409 | Would exceed eight active products for a flag | Explain flag limit and require another flag removal first |
| `INTERNAL_ERROR` | 500 | Safe unknown server/storage failure | Show safe retry state; never auto-retry mutations |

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

A-021 records a `/shop` to `/products` compatibility redirect for the existing customer navbar. The canonical Shop route remains `/products`. A-022 records the CAT-005 admin-list pagination and multipart implementation bounds frozen for the fixture-backed frontend baseline.
