const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'bidnest_dev_access_secret_2026',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'bidnest_dev_refresh_secret_2026',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  ANTI_SNIPE_WINDOW_MINUTES: Number(process.env.ANTI_SNIPE_WINDOW_MINUTES) || 3,
  ANTI_SNIPE_EXTEND_MINUTES: Number(process.env.ANTI_SNIPE_EXTEND_MINUTES) || 5,
  ANTI_SNIPE_MAX_EXTENSIONS: Number(process.env.ANTI_SNIPE_MAX_EXTENSIONS) || 3,
  DEFAULT_COMMISSION_PERCENT: Number(process.env.DEFAULT_COMMISSION_PERCENT) || 5,
};
