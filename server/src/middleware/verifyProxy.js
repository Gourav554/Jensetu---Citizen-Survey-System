import { createHash, timingSafeEqual } from 'node:crypto';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const HEALTH_PATH = '/api/v1/health'; // the hosting service checks this directly
const digest = (value) => createHash('sha256').update(value).digest();
const expected = digest(env.originSecret);

// With ORIGIN_SECRET set, the API answers only the website's own proxy, which adds this header.
// Nobody can then go around it, or make up the IP address that it passes on.
export default function verifyProxy(req, _res, next) {
  const isAllowed =
    !env.originSecret ||
    req.path === HEALTH_PATH ||
    timingSafeEqual(digest(req.get('X-Origin-Secret') ?? ''), expected);
  if (!isAllowed) throw ApiError.forbidden('Requests must come through the website');
  next();
}
