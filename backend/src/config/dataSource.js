const { DataSource } = require('typeorm');
const path = require('path');
const env = require('./env');
const { entities } = require('../models');
const { InitialMarketSphereSchema1766160000000 } = require('../db/migrations/1766160000000-InitialMarketSphereSchema');

const databaseUrl = new URL(env.databaseUrl);
const isNeon = databaseUrl.hostname.toLowerCase().endsWith('.neon.tech');

if (isNeon) {
  databaseUrl.searchParams.delete('sslmode');
}

const AppDataSource = new DataSource({
  type: 'postgres',
  url: databaseUrl.toString(),
  ssl: isNeon ? { rejectUnauthorized: true } : undefined,
  entities,
  migrations: [path.join(__dirname, '../db/migrations/*.{js,cjs}')],
  migrationsTableName: 'typeorm_migrations',
  migrationsRun: false,
  synchronize: false,
  logging: false,
  extra: {
    max: process.env.VERCEL ? 2 : 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  },
});

module.exports = { AppDataSource };

