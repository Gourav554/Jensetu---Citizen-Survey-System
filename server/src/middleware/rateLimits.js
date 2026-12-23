import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import ApiError from '../utils/ApiError.js';

const MINUTE_MS = 60_000;

function limiter(options) {
  return rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Wait a while, then try again');
    },
    ...options,
  });
}

// A ceiling against floods. An office can share one address, so it is far above normal use.
export const requestLimit = limiter({ windowMs: MINUTE_MS, limit: 1500 });

// Failed sign-ins for one email from one address. Including the address stops a stranger
// from locking someone else out.
export const loginAccountLimit = limiter({
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.valid.body.email}`,
});

// Failed sign-ins across all emails. Generous, because an office can share one address.
export const loginAddressLimit = limiter({
  windowMs: 15 * MINUTE_MS,
  limit: 100,
  skipSuccessfulRequests: true,
});

export const registrationLimit = limiter({ windowMs: 60 * MINUTE_MS, limit: 30 });

export const passwordChangeLimit = limiter({
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.user.id,
});
