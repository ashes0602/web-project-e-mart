# Project Requirements Audit

Status reflects repository inspection on 2026-12-19. Implemented means code or repository evidence exists; it does not claim a hosted deployment unless stated.

## Common requirements

| Area | Status | Evidence or remaining work |
|---|---|---|
| Technology stack | Implemented | React/Vite, Node/Express, PostgreSQL/Neon. |
| Authentication | Implemented | JWT, bcrypt password hashes, protected API routes. |
| Authorization | Implemented | Buyer, vendor, operations, admin role middleware and ownership checks. |
| Database | Implemented | Normalized schema, keys, constraints, indexes, TypeORM DataSource, migrations, transactions. |
| Frontend | Implemented | Responsive CSS, React Router, reusable components, forms and browser/API validation. |
| Backend | Implemented | REST routes, controllers, services, request validation and centralized error handling. |
| Core features | Implemented | Search, filters, sort, pagination, uploads, notifications. |
| Workflow/history | Implemented | Vendor approval, order, shipment, return/dispute status history. |
| Dashboards | Implemented | Buyer/vendor/operations/admin flows and role dashboards with KPIs/charts. |
| Reports | Implemented | Sales/commission and fulfilment/returns CSV; printable invoices. |
| Security | Implemented with limits | JWT/RBAC, parameterized SQL, upload size/MIME filtering, protected sensitive actions. Upload MIME checks are not content-signature scanning. |
| Audit trail | Implemented | Audit log records for important business actions. |
| Testing | Partial | Unit tests and an importable Postman collection exist. A Postman run export/evidence still needs to be captured. |
| Version control | Partial/unverifiable | Repository has two commits, including one aggregate project update. Individual group-member commit evidence cannot be inferred. |
| Deployment | Partial/unverified | Neon migration/seed and local API startup were verified. Vercel/Netlify URLs and live deployment verification are not in the repository. |
| Documentation | Implemented | SRS, ERD, data dictionary, use cases, API, deployment, user and testing docs added. |
| Screenshots | Outstanding | No application screenshots were provided and no browser capture runtime is available here. Capture UI and Postman-run screenshots into docs/screenshots before submission. |
| Individual contribution | External requirement | Each member must prepare a demo of their own work for the viva; code cannot establish or substitute for this. |

## MarketSphere functionality

Repository routes, services, schema, and frontend contain the required buyer/vendor/operations/admin roles; vendor onboarding/approval; storefronts; catalog taxonomies, attributes, variants and images; cart/wishlist; discovery filters/sorting/pagination; verified reviews; coupons; checkout with simulated payment; vendor order splitting; stock reservations; cancellation/status rules; tracking; returns/refunds/replacements; disputes; commission/payout ledger; analytics/moderation; invoices; notifications; recommendations; order chat; and scheduled flash sales.

## Deployment caveats

- Netlify SPA fallback and cross-origin API/Socket.IO URL configuration are included.
- Vercel uploads use temporary disk and are not durable; configure object storage for persistent uploaded content.
- Vercel/Netlify deployment still needs project environment variables, live URLs, and post-deploy checks.
