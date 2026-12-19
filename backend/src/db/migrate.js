const { AppDataSource } = require('../config/dataSource');

async function migrate() {
  await AppDataSource.initialize();
  try {
    const migrations = await AppDataSource.runMigrations();
    console.log(migrations.length ? 'Database migrations applied.' : 'Database schema is already up to date.');
  } finally {
    await AppDataSource.destroy();
  }
}

if (require.main === module) {
  migrate().catch((error) => {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  });
}

module.exports = { migrate };
