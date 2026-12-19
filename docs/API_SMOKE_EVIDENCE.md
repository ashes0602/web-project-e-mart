# API Smoke Evidence

Executed on 2026-12-19 against the locally running Express/Socket.IO server connected to the configured Neon database. The JWT value was not recorded.

| Check | Result |
|---|---|
| GET /api/health | HTTP 200, success=true |
| GET /api/products/taxonomies | HTTP 200, success=true |
| GET /api/products?q=keyboard&sort=price_asc&page=1&limit=5 | HTTP 200, success=true |
| POST /api/auth/login with seeded buyer | HTTP 200, token returned |
| GET /api/auth/me with buyer JWT | HTTP 200, buyer identity returned |
| GET /api/orders/my without JWT | HTTP 401 |
| GET /api/analytics/platform with buyer JWT | HTTP 403 |

The automated unit suite is documented in TESTING.md. The Postman collection includes response assertions, but the Postman application runner has not been executed; capture and add its exported run report before submission.
