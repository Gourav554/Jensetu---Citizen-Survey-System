import { ACCOUNT_STATUS } from '../constants/enums.js';
import User from '../models/User.js';
import { isSessionOpen, readSessionToken } from '../services/sessionService.js';
import ApiError from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/token.js';

const sessionEnded = () =>
  new ApiError(401, 'SESSION_ENDED', 'Your session has ended. Sign in again');

// Reads the account and session on every request, so deactivation, role changes, logout and
// password changes apply to the very next one.
export async function authenticate(req, _res, next) {
  const token = readSessionToken(req);
  if (!token) throw ApiError.unauthorized();

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch {
    throw sessionEnded();
  }

  const [user, sessionOpen] = await Promise.all([
    User.findById(claims.sub),
    isSessionOpen(claims.jti, claims.sub),
  ]);
  if (!user) throw sessionEnded();
  if (user.status !== ACCOUNT_STATUS.ACTIVE) throw ApiError.accountBlocked(user.status, 401);
  if (!sessionOpen || user.passwordChangedAfter(claims.iat)) throw sessionEnded();

  req.user = user;
  req.sessionId = claims.jti;
  next();
}

// Use after authenticate: router.use(authenticate, authorize(ROLES.ADMINISTRATOR))
export function authorize(...roles) {
  if (roles.length === 0 || roles.includes(undefined)) {
    throw new Error('authorize() needs at least one valid role');
  }
  return (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}
