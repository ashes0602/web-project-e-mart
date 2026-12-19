# MarketSphere REST API

Base path: /api. JSON responses use a success flag and data or message field. Protected endpoints require Authorization: Bearer <JWT>. Roles are buyer, vendor, operations, and admin. Multipart endpoints use the field names noted below.

## System and authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | /health | Public | Service health |
| POST | /auth/register | Public | Register buyer/vendor |
| POST | /auth/login | Public | Login and receive JWT |
| GET | /auth/me | Authenticated | Current account |
| GET | /auth/addresses | Authenticated | List addresses |
| POST | /auth/addresses | Authenticated | Add address |
| DELETE | /auth/addresses/:id | Authenticated | Delete own address |

Registration fields include fullName, email, password, optional phone, role, and vendor storeName/storeDescription. Login fields are email and password.

## Vendors and catalog

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | /vendors | Public | List vendors |
| GET | /vendors/:slugOrId | Public | Storefront |
| GET/PUT | /vendors/me/profile | Vendor | View/update own profile; multipart verification_doc |
| PATCH | /vendors/:id/status | Admin/operations | Approval/status decision |
| GET | /products/taxonomies | Public | Categories, brands, tags |
| GET | /products | Public/optional JWT | Search and filter catalog |
| GET | /products/recommendations | Public/optional JWT | Personalized/trending products |
| GET | /products/:idOrSlug | Public/optional JWT | Product details |
| GET | /products/vendor/mine | Vendor | Own products |
| POST | /products | Vendor | Create item; multipart images, up to six |
| PUT | /products/:id | Vendor | Update own item |
| POST | /products/:id/variants | Vendor | Add SKU variant |
| PATCH | /products/variants/:variantId | Vendor | Update own variant price/stock |
| POST | /products/:id/images | Vendor | Add images, up to six |
| PATCH | /products/:id/moderate | Admin/operations | Moderate product |
| GET | /products/variants/list | Vendor/admin/operations | Actor-visible variants |

Catalog query parameters include q, category, brand, vendorId, tag, minPrice, maxPrice, minRating, inStock, flashSaleOnly, sort, page, and limit.

## Buyer shopping and orders

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | /shop/cart | Authenticated | Read cart |
| POST | /shop/cart/items | Authenticated | Add variant_id and quantity |
| PATCH/DELETE | /shop/cart/items/:itemId | Authenticated | Update/remove cart item |
| GET | /shop/wishlist | Authenticated | Read wishlist |
| POST | /shop/wishlist/:productId/toggle | Authenticated | Toggle wishlist item |
| POST | /orders/reserve | Buyer | Reserve checkout stock |
| POST | /orders/validate-coupon | Authenticated | Preview coupon |
| POST | /orders | Buyer | Place order with address, delivery_option, payment_method |
| GET | /orders/my | Buyer | Buyer order history |
| POST | /orders/:vendorOrderId/cancel | Authenticated | Request eligible cancellation |

## Fulfilment, finance, reviews

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | /fulfillment/vendor-orders | Vendor/operations/admin | List accessible orders |
| PATCH | /fulfillment/vendor-orders/:vendorOrderId/status | Vendor/operations/admin | Advance order and tracking |
| GET/POST | /fulfillment/returns | Authenticated; create is buyer | List/create return or replacement; multipart evidence |
| PATCH | /fulfillment/returns/:id/status | Vendor/operations/admin | Process return |
| GET/POST | /fulfillment/disputes | Authenticated; create buyer/vendor | List/create dispute |
| PATCH | /fulfillment/disputes/:id/resolve | Operations/admin | Resolve dispute |
| GET | /finance/ledger | Vendor | Own payout ledger |
| POST | /finance/payouts | Vendor | Request payout |
| GET | /finance/payouts/all | Operations/admin | List payout requests |
| PATCH | /finance/payouts/:id | Admin | Process payout |
| GET | /finance/invoices/:orderId | Authorized participant | Invoice data |
| GET | /reviews/product/:productId | Public | Product reviews |
| POST | /reviews | Buyer | Verified-purchase review |
| GET | /reviews/moderation | Operations/admin | Moderation queue |
| PATCH | /reviews/:id/moderate | Operations/admin | Moderate review |

## Administration, notifications, analytics

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET/POST | /admin/coupons | Admin/vendor | List/create applicable coupons |
| PATCH | /admin/coupons/:id/toggle | Admin/vendor | Toggle coupon |
| GET | /admin/users | Admin | List users |
| PATCH | /admin/users/:id/toggle | Admin | Activate/deactivate user |
| POST/DELETE | /admin/categories, /admin/brands, /admin/tags | Admin/operations | Manage taxonomies |
| GET | /flash-sales/active | Public | Active flash sales |
| POST | /flash-sales | Admin/operations | Create sale |
| POST | /flash-sales/:id/items | Admin/operations/vendor | Add sale item |
| GET/POST | /chat/:vendorOrderId | Authenticated | Read/send order messages |
| GET | /notifications | Authenticated | List own notifications |
| PATCH | /notifications/:id/read | Authenticated | Mark one read |
| POST | /notifications/read-all | Authenticated | Mark all read |
| GET | /analytics/vendor | Vendor | Vendor KPIs |
| GET | /analytics/platform | Admin/operations | Platform KPIs |
| GET | /analytics/audit-logs | Admin/operations | Audit history |
| GET | /analytics/reports/sales-commission | Admin/operations/vendor | Sales report; format=csv downloads |
| GET | /analytics/reports/fulfilment-returns | Admin/operations/vendor | Fulfilment report; format=csv downloads |

Order stages, ownership checks, and detailed business validation are enforced by the service layer. The importable Postman collection in postman/MarketSphere.postman_collection.json provides request examples; set its base URL and role credentials before running mutating requests.
