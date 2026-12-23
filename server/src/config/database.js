import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

mongoose.set('runValidators', true);
// An unknown field in a filter is an error, never a silently wider match.
mongoose.set('strictQuery', 'throw');

const PING_TIMEOUT_MS = 2000;
let transactionsSupported = false;

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
mongoose.connection.on('error', (error) => logger.error('MongoDB error', { reason: error.message }));

export async function connectDatabase(uri = env.mongoUri) {
  await mongoose.connect(uri, {
    // In production, indexes are built deliberately with `npm run db:indexes`.
    autoIndex: !env.isProduction,
    serverSelectionTimeoutMS: 5000,
  });
  const server = await mongoose.connection.db.admin().command({ hello: 1 });
  transactionsSupported = Boolean(server.setName || server.msg === 'isdbgrid');
  logger.info('MongoDB connected', {
    database: mongoose.connection.name,
    transactions: transactionsSupported,
  });
}

// Runs work(session) so that all its writes succeed or none do. A standalone MongoDB has no
// transactions: there the writes run in order, so validate everything before the first one.
export async function inTransaction(work) {
  if (!transactionsSupported) return work(null);
  let result;
  await mongoose.connection.transaction(async (session) => {
    result = await work(session);
  });
  return result;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export async function isDatabaseHealthy() {
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected) return false;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), PING_TIMEOUT_MS);
  });
  const ping = mongoose.connection.db.command({ ping: 1 }).then(
    () => true,
    () => false,
  );
  try {
    return await Promise.race([ping, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
