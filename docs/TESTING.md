# Testing and API Evidence

## Automated checks run during the requirements audit

- Backend unit suite: npm test — 5 tests passed.
- Frontend production build: npm run build — completed successfully.
- Backend JavaScript syntax checks: passed.
- Neon schema migration: applied, then rerun as an up-to-date no-op.
- Neon seed: completed on the empty database; rerun skipped existing seed data.
- Backend startup and GET /api/health: startup succeeded and health returned HTTP 200.
- Live schema audit: 32/32 tables, 294/294 model columns, 35/35 declared indexes, and 59/59 foreign keys matched.

## Postman

Import postman/MarketSphere.postman_collection.json. Set apiBase to the local API or deployed Vercel API base. Enter demo or test credentials in the collection variables, log in for the role being tested, and then run that role's requests. Requests that create orders, statuses, reviews, payouts, products, or returns are mutating; use a test database.

The collection contains Postman assertions but has not been run by the Postman application in this repository. Save a Postman collection-run export or screenshots here after the team runs it against the target deployment.
