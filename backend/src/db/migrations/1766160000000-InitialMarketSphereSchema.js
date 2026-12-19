const fs = require('fs');
const path = require('path');

class InitialMarketSphereSchema1766160000000 {
  async up(queryRunner) {
    const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
    const statements = schema.split(';').map((sql) => sql.trim()).filter(Boolean);
    for (const statement of statements) await queryRunner.query(statement);
  }

  async down() {
    throw new Error('The initial schema migration is irreversible to protect existing data.');
  }
}

module.exports = { InitialMarketSphereSchema1766160000000 };
