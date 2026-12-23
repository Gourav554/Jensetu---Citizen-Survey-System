import { randomUUID } from 'node:crypto';
import logger from '../utils/logger.js';

// Gives each request an id and logs its outcome. Query strings are left out: they can hold personal data.
export default function requestContext(req, res, next) {
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const startedAt = performance.now();
  const path = req.originalUrl.split('?')[0];
  res.on('finish', () => {
    logger.info('request', {
      requestId: req.id,
      method: req.method,
      path,
      status: res.statusCode,
      ms: Math.round(performance.now() - startedAt),
    });
  });
  next();
}
