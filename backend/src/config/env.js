const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/marketsphere',
  jwtSecret: process.env.JWT_SECRET || 'marketsphere_super_secret_dev_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  defaultCommissionRate: Number(process.env.DEFAULT_COMMISSION_RATE || 10.0),
  reservationTtlMinutes: Number(process.env.RESERVATION_TTL_MINUTES || 15),
};
