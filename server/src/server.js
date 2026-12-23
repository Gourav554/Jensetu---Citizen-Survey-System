import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import env from './config/env.js';
import logger from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;
// Longer than the proxy in front keeps a connection, or it may reuse one that has just been closed.
const KEEP_ALIVE_MS = 120_000;

try {
  await connectDatabase();
} catch (error) {
  logger.error('Could not connect to MongoDB. Check MONGODB_URI and that the server is running', {
    reason: error.message,
  });
  process.exit(1);
}

const server = app.listen(env.port, (error) => {
  if (error) {
    logger.error('Could not start the API', { port: env.port, reason: error.message });
    process.exit(1);
  }
  logger.info('API listening', { port: env.port, environment: env.nodeEnv });
});

server.keepAliveTimeout = KEEP_ALIVE_MS;
server.headersTimeout = KEEP_ALIVE_MS + 5000;

let stopping = false;
function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  logger.info('Shutting down', { signal });
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
