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
- [SRS](docs/SRS.md) | [ERD](docs/ERD.md) | [Data Dictionary](docs/DATA_DICTIONARY.md) | [Use Cases](docs/USE_CASES.md) | [API Docs](docs/API_DOCS.md) | [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- Postman Collection: [MarketSphere_API.postman_collection.json](postman/MarketSphere_API.postman_collection.json)
- Backend Unit Tests: `cd backend && npm test`
