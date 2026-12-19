const { pool } = require('../config/db');
const { syncDatabase } = require('../models');

async function migrate() {
  console.log('Syncing MarketSphere database models...');
  await syncDatabase({ seedIfEmpty: false });
  console.log('All model tables and indexes synced successfully.');
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

module.exports = { migrate };
