import { isDatabaseHealthy } from '../config/database.js';

// 200 when the API can serve requests, 503 when it is running without its database.
export async function getHealth(_req, res) {
  const healthy = await isDatabaseHealthy();
  res
    .status(healthy ? 200 : 503)
    .set('Cache-Control', 'no-store')
    .json({
      success: healthy,
      data: {
        status: healthy ? 'ok' : 'degraded',
        database: healthy ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
      },
    });
}
