import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));
const ENVIRONMENTS = ['development', 'test', 'production'];
const MIN_SECRET_LENGTH = 32;

// Tests supply their own variables so they can never reach the configured database.
if (process.env.NODE_ENV !== 'test' && existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const UNIT_MS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
const MAX_SESSION_MS = 7 * UNIT_MS.d;

const problems = [];

function read(name, fallback) {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (fallback !== undefined) return fallback;
  problems.push(`${name} is required`);
  return '';
}

function readInteger(name, fallback, min, max) {
  const value = Number(read(name, String(fallback)));
  if (!Number.isInteger(value) || value < min || value > max) {
    problems.push(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

const nodeEnv = read('NODE_ENV', 'development');
if (!ENVIRONMENTS.includes(nodeEnv)) {
  problems.push(`NODE_ENV must be one of: ${ENVIRONMENTS.join(', ')}`);
}

const jwtSecret = read('JWT_SECRET');
if (jwtSecret && jwtSecret.length < MIN_SECRET_LENGTH) {
  problems.push(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
}

const jwtExpiresIn = read('JWT_EXPIRES_IN', '8h');
const sessionMs = /^\d+[smhd]$/.test(jwtExpiresIn) ? parseInt(jwtExpiresIn, 10) * UNIT_MS[jwtExpiresIn.at(-1)] : 0;
if (sessionMs <= 0 || sessionMs > MAX_SESSION_MS) {
  problems.push('JWT_EXPIRES_IN must look like 30m or 8h, and be at most 7d');
}

const clientOrigins = read('CLIENT_ORIGINS', nodeEnv === 'production' ? undefined : 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
for (const origin of clientOrigins) {
  // A path, a wildcard or a missing https:// would never match what browsers send.
  if (!URL.canParse(origin) || new URL(origin).origin !== origin) {
    problems.push(`CLIENT_ORIGINS: ${origin} must look like https://example.org`);
  } else if (nodeEnv === 'production' && !/^https:|^http:\/\/localhost(:|$)/.test(origin)) {
    problems.push(`CLIENT_ORIGINS: ${origin} must use https in production`);
  }
}

const originSecret = read('ORIGIN_SECRET', '');
if (originSecret && originSecret.length < MIN_SECRET_LENGTH) {
  problems.push(`ORIGIN_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
}

const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: readInteger('PORT', 5000, 0, 65535),
  mongoUri: read('MONGODB_URI'),
  clientOrigins: Object.freeze(clientOrigins),
  // Known only to the website's proxy. When set, requests that did not come through it are refused.
  originSecret,
  // Number of reverse proxies in front of the API; 0 ignores X-Forwarded-For.
  trustProxy: readInteger('TRUST_PROXY', 0, 0, 10),
  jwt: Object.freeze({
    secret: jwtSecret,
    expiresIn: jwtExpiresIn,
    expiresInMs: sessionMs,
  }),
  bcryptRounds: readInteger('BCRYPT_ROUNDS', 12, nodeEnv === 'test' ? 4 : 10, 15),
});

if (problems.length > 0) {
  throw new Error(`Invalid environment configuration:\n - ${problems.join('\n - ')}\nSee server/.env.example.`);
}

export default env;
