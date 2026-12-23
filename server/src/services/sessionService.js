import env from '../config/env.js';
import { LOGIN_STATUS } from '../constants/enums.js';
import LoginHistory from '../models/LoginHistory.js';
import { readCookie, userAgentOf } from '../utils/request.js';
import { signAccessToken } from '../utils/token.js';

const COOKIE_NAME = 'jansetu_session';
const COOKIE_OPTIONS = Object.freeze({
  httpOnly: true, // page scripts cannot read the token
  sameSite: 'strict',
  secure: env.isProduction,
  path: '/api',
});

export const readSessionToken = (request) => readCookie(request, COOKIE_NAME);

export function sendSessionCookie(response, token) {
  response.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, maxAge: env.jwt.expiresInMs });
}

export function clearSessionCookie(response) {
  response.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}

export async function startSession(user, request) {
  const session = await LoginHistory.create({
    user: user._id,
    email: user.email,
    status: LOGIN_STATUS.SUCCESS,
    ipAddress: request?.ip,
    userAgent: userAgentOf(request),
  });
  return signAccessToken(user._id, session._id);
}

export async function isSessionOpen(sessionId, userId) {
  const session = await LoginHistory.exists({
    _id: sessionId,
    user: userId,
    status: LOGIN_STATUS.SUCCESS,
    loggedOutAt: null,
  });
  return Boolean(session);
}

const close = (filter, endReason) =>
  LoginHistory.updateMany(
    { ...filter, status: LOGIN_STATUS.SUCCESS, loggedOutAt: null },
    { loggedOutAt: new Date(), endReason },
  );

export const endSession = (sessionId, endReason) => close({ _id: sessionId }, endReason);

export const endAllSessions = (userId, endReason, { except } = {}) =>
  close({ user: userId, ...(except && { _id: { $ne: except } }) }, endReason);
