import jwt from 'jsonwebtoken';
import env from '../config/env.js';

const ALGORITHM = 'HS256';
const ISSUER = 'jansetu-api';

// The role is left out on purpose: it is always read from the account, never trusted from a token.
export function signAccessToken(userId, sessionId) {
  return jwt.sign({}, env.jwt.secret, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: String(userId),
    jwtid: String(sessionId),
    expiresIn: env.jwt.expiresIn,
  });
}

export function verifyAccessToken(token) {
  const claims = jwt.verify(token, env.jwt.secret, { algorithms: [ALGORITHM], issuer: ISSUER });
  if (!claims.sub || !claims.jti) throw new Error('Incomplete token');
  return claims;
}
