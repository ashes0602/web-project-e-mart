const { AppDataSource } = require('./dataSource');

let initialization;
let schemaReady;

function initializeDataSource() {
  if (AppDataSource.isInitialized) return Promise.resolve(AppDataSource);
  if (!initialization) {
    initialization = AppDataSource.initialize().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

function toPgResult(result) {
  return {
    rows: result.records || [],
    rowCount: result.affected ?? null,
  };
}

async function query(sql, parameters) {
  const runner = AppDataSource.createQueryRunner();
  await runner.connect();
  try {
    return toPgResult(await runner.query(sql, parameters, true));
  } finally {
    await runner.release();
  }
}

async function ensureSchemaInitialized() {
  if (!schemaReady) {
    schemaReady = query("SELECT to_regclass('public.typeorm_migrations') AS migrations")
      .then(async ({ rows }) => {
        if (!rows[0]?.migrations) {
          throw new Error('Database schema is missing. Run npm run db:migrate before starting the backend.');
        }
        const result = await query(
          'SELECT 1 FROM typeorm_migrations WHERE name = $1',
          ['InitialMarketSphereSchema1766160000000']
        );
        if (!result.rows.length) {
          throw new Error('MarketSphere schema migration is not recorded. Run npm run db:migrate before starting the backend.');
        }
      })
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

async function initializeDatabase({ seedIfEmpty = false } = {}) {
  await initializeDataSource();
  await ensureSchemaInitialized();
  if (seedIfEmpty) {
    const { rows } = await query('SELECT COUNT(*)::int AS count FROM users');
    if (rows[0].count === 0) {
      const { seed } = require('../db/seed');
      await seed();
    }
  }
}

async function withTransaction(callback) {
  const runner = AppDataSource.createQueryRunner();
  await runner.connect();
  try {
    await runner.startTransaction();
    const result = await callback({
      query: async (sql, parameters) => toPgResult(await runner.query(sql, parameters, true)),
    });
    await runner.commitTransaction();
    return result;
  } catch (error) {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    throw error;
  } finally {
    await runner.release();
  }
}

module.exports = {
  AppDataSource,
  initializeDataSource,
  ensureSchemaInitialized,
  initializeDatabase,
  query,
  withTransaction,
  closeDataSource: () => (AppDataSource.isInitialized ? AppDataSource.destroy() : Promise.resolve()),
};
