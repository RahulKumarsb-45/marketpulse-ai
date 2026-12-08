import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const sessionSecret =
  process.env.SESSION_SECRET ||
  (nodeEnv === 'test' ? 'test-only-session-secret-minimum-32-chars-long' : '');

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must be set and at least 32 characters long.');
}

const databaseUrl = process.env.DATABASE_URL || '';
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set to a valid PostgreSQL connection string.');
}

const corsOriginRaw = process.env.CORS_ORIGIN || 'http://localhost:3000';
const corsOrigins = corsOriginRaw
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 4000),
  databaseUrl,
  sessionSecret,
  corsOrigin: corsOrigins[0] || 'http://localhost:3000',
  corsOrigins,
  cookieName: 'mp_session',
  isProd: nodeEnv === 'production',
};
