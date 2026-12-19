# MarketSphere — Multi-Vendor E-Commerce & Order Fulfilment Platform
**Group 5 | Web Engineering PERN Stack Semester Project (5A Morning)**

MarketSphere is a full-stack PERN (**PostgreSQL, Express.js, React.js, Node.js**) multi-vendor e-commerce and order fulfilment platform implementing role-based access control (`buyer`, `vendor`, `operations`, `admin`), atomic stock reservations, vendor order splitting, approval/fulfilment/return/dispute workflows, commission & payout ledgers, scheduled flash sales, personalized recommendations, downloadable reports, audit trails, and real-time Socket.IO buyer-seller order chat.

## Quick Start

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 15+ (tested for PostgreSQL 18)

### 2. Database Setup
```bash
# Create database
createdb marketsphere
# Or via psql: CREATE DATABASE marketsphere;
```

### 3. Backend Setup
```bash
cd backend
cp .env.example .env   # Update DATABASE_URL / PG credentials & JWT_SECRET
npm install
npm run db:migrate     # Applies normalized schema, constraints, indexes
npm run db:seed        # Seeds demo users, vendors, products, variants, flash sales, orders, etc.
npm run dev            # Runs API + Socket.IO server on http://localhost:5000
```

### 4. Frontend Setup
```bash
cd frontend
npm install
npm run dev            # Runs React + Vite app on http://localhost:5173
```

### 5. Docker Compose (Full Stack Deployment)
```bash
docker compose up --build
```

## Demo Accounts (Seeded)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@marketsphere.com` | `Password123!` |
| **Operations** | `ops@marketsphere.com` | `Password123!` |
| **Vendor (TechNova)** | `vendor.technova@marketsphere.com` | `Password123!` |
| **Vendor (UrbanStyle)** | `vendor.urbanstyle@marketsphere.com` | `Password123!` |
| **Buyer** | `buyer.ali@marketsphere.com` | `Password123!` |

## Documentation & Testing
- [SRS](docs/SRS.md) | [ERD](docs/ERD.md) | [Data Dictionary](docs/DATA_DICTIONARY.md) | [Use Cases](docs/USE_CASES.md) | [API Docs](docs/API_DOCS.md) | [Deployment Guide](docs/DEPLOYMENT_GUIDE.md) | [User Guide](docs/USER_GUIDE.md) | [Requirements Audit](docs/REQUIREMENTS_AUDIT.md) | [Testing](docs/TESTING.md) | [API Smoke Evidence](docs/API_SMOKE_EVIDENCE.md)
- Postman Collection: [MarketSphere.postman_collection.json](postman/MarketSphere.postman_collection.json)
- Backend Unit Tests: `cd backend && npm test`

## Neon and TypeORM deployment

The backend uses one TypeORM DataSource for initialization, migrations, raw SQL queries, and transactions. Configure DATABASE_URL with the pooled connection string from the Neon dashboard; do not commit it to the repository. Neon connections use TLS with certificate verification. Local PostgreSQL connections do not use TLS.

Initialize or update the database before starting the production backend:

~~~bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm start
~~~

db:migrate runs versioned TypeORM migrations with schema synchronization disabled. The initial migration uses the existing src/db/schema.sql, including its indexes, constraints, and foreign keys. It uses CREATE IF NOT EXISTS and its rollback is intentionally disabled so an initial migration cannot drop existing MarketSphere data. It is safe to run when the full schema already exists. CREATE IF NOT EXISTS creates absent tables and indexes but does not reconcile columns in a manually altered existing table; handle future schema changes with reviewed migrations.

For Vercel, set the backend project root to backend and add DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, and CLIENT_URL as project environment variables. Run npm run db:migrate once against the Neon URL before deploying code that depends on a new migration. Do not run migrations during each serverless function startup. Use Neon's pooled URL for the Vercel runtime.
~~~

To create a future migration from the backend directory, run:

~~~bash
npx typeorm migration:create src/db/migrations/AddYourChange --outputJs
~~~

Write explicit SQL in the migration up method and a safe, reviewed rollback in down. The DataSource loads JavaScript migrations from src/db/migrations automatically. Do not use TypeORM schema synchronization or generated destructive diffs against production.
~~~
