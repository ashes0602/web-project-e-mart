# MarketSphere Software Requirements Specification

## Purpose and scope

MarketSphere is a multi-vendor ecommerce platform for buyers, vendors, operations staff, and administrators. It supports product discovery, checkout, split vendor orders, fulfilment, returns, payouts, reporting, and order-linked chat.

## User roles

- Buyer: browse products, maintain addresses, cart and wishlist, place/cancel eligible orders, request returns, review purchased items, and open disputes.
- Vendor: maintain a storefront and catalog, fulfil assigned orders, provide shipment information, manage eligible promotions, view sales and ledger data, and request payouts.
- Operations: review vendors and catalog items, manage fulfilment and returns, resolve disputes, and view platform reports.
- Admin: manage users and taxonomies, moderate content, manage payouts and promotions, and access platform reports and audit history.

## Functional requirements

1. Registration supports buyer and vendor accounts; vendor accounts begin pending approval.
2. Authentication uses signed JWTs; passwords are hashed before storage.
3. API middleware enforces authentication and role checks.
4. Catalog discovery supports text search, category, brand, vendor, tag, price, rating, stock, flash-sale filters, sorting, and pagination.
5. Products have variants, SKUs, inventory, multiple images, tags, and attributes.
6. Buyers can use a cart, wishlist, saved addresses, coupons, and delivery choices.
7. Checkout reserves stock, creates a parent order and vendor-specific child orders, and records the selected simulated payment method/status.
8. Order stages, cancellations, shipments, returns, replacements, refunds, and disputes are role controlled and recorded in history tables.
9. The system calculates vendor commission, maintains a payout ledger, and reports low stock.
10. Reviews require a verified purchase and can be moderated.
11. Notifications cover order, return, and stock events. Recommendations use product and purchase activity.
12. Dashboards provide role-specific summaries and charts. Sales/commission and fulfilment/returns reports support CSV export; invoices can be printed.

## Data requirements

PostgreSQL stores normalized entities with primary keys, foreign keys, unique/check constraints, indexes, and transactions for multi-step updates. Schema changes are applied through TypeORM migrations. TypeORM schema synchronization is disabled.

## Quality and security requirements

- Validate request input and return centralized JSON errors.
- Enforce ownership and role checks for sensitive operations.
- Use parameterized SQL through the TypeORM DataSource query interface.
- Limit and filter uploaded file types and sizes; generate random stored filenames.
- Keep secrets in environment variables.
- Preserve API behavior and existing records during migrations.
- Support responsive React routing and local/Docker/Vercel API startup.

## Assumptions and limits

Payment is simulated; no external payment processor is configured. Vercel temporary file storage is not durable, so persistent production uploads require an object-storage service. Live deployment URLs, screenshot evidence, and team-member contribution records are maintained outside this repository.
