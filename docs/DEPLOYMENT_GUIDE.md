# Deployment Guide

## Neon database

1. Create a Neon PostgreSQL project and copy its pooled connection string from the dashboard.
2. Set DATABASE_URL in the backend environment. The TypeORM DataSource enables TLS with certificate verification for Neon hosts.
3. From backend, install packages and run npm run db:migrate.
4. Run npm run db:seed only when demo seed data is wanted. It skips if users already exist.
5. Set JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, PORT, and NODE_ENV in the backend environment. Never commit secrets.

The production DataSource uses synchronize=false. Run migrations explicitly before deploying code that needs them. The initial migration is idempotent for the existing full schema and is intentionally irreversible. New migrations should be reviewed and run before the application release.

## Vercel backend

Set the Vercel project root to backend. Configure DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, and NODE_ENV=production. Set CLIENT_URL to the deployed Netlify origin. Deploy after applying migrations manually with the same Neon DATABASE_URL.

The server exports its HTTP/Socket.IO server and does not bind a local port when imported. Runtime database connections reuse one TypeORM DataSource with a small pool. Vercel upload files are written under the function temporary directory and are not durable across instances or deployments. Use object storage for durable product images and vendor documents before relying on those uploads in production.

## Netlify frontend

Set the Netlify base directory to frontend and build command to npm run build; publish directory is dist. Set VITE_API_URL to the full backend API base ending in /api, for example the Vercel origin plus /api. Set VITE_SOCKET_URL to the backend origin (without /api) if it cannot be derived from VITE_API_URL. Set the backend CLIENT_URL to the Netlify site origin.

The public _redirects file supplies the SPA fallback for React Router deep links. Rebuild after changing VITE_* variables because Vite embeds them at build time.

## Local and Docker

For local development, configure DATABASE_URL, run backend npm run db:migrate and npm run db:seed, then start the backend and frontend development servers. Docker Compose waits for PostgreSQL, runs the migration and guarded seed, then starts the API.
