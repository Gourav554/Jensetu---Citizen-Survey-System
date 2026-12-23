import { randomBytes } from 'node:crypto';

// Import this first: it must run before src/config/env.js is loaded.
const base = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = `${base.replace(/\/$/, '')}/jansetu_test_${randomBytes(6).toString('hex')}`;
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.BCRYPT_ROUNDS = '4';
process.env.CLIENT_ORIGINS = 'http://localhost:5173';
