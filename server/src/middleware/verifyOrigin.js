import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Cross-site request protection, on top of the SameSite cookie. Browsers always send Origin with a write.
export default function verifyOrigin(req, _res, next) {
  const origin = req.get('Origin');
  if (!SAFE_METHODS.has(req.method) && origin && !env.clientOrigins.includes(origin)) {
    throw ApiError.forbidden('Requests from this site are not accepted');
  }
  next();
}
