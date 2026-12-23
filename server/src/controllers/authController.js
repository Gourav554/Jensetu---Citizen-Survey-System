import { SESSION_END } from '../constants/enums.js';
import * as authService from '../services/authService.js';
import {
  clearSessionCookie,
  endSession,
  readSessionToken,
  sendSessionCookie,
} from '../services/sessionService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { verifyAccessToken } from '../utils/token.js';

export async function register(req, res) {
  sendSuccess(res, await authService.register(req.valid.body, req), { statusCode: 201 });
}

export const loginAs = (role) => async (req, res) => {
  const { token, profile } = await authService.login(req.valid.body, role, req);
  sendSessionCookie(res, token);
  sendSuccess(res, profile);
};

// Always succeeds, so an expired session can still be cleared from the browser.
export async function logout(req, res) {
  let sessionId;
  try {
    sessionId = verifyAccessToken(readSessionToken(req)).jti;
  } catch {
    sessionId = undefined;
  }
  if (sessionId) await endSession(sessionId, SESSION_END.LOGOUT);
  clearSessionCookie(res);
  sendSuccess(res, null);
}

export function getMe(req, res) {
  sendSuccess(res, authService.ownProfile(req.user));
}

export async function updateMe(req, res) {
  sendSuccess(res, await authService.updateOwnProfile(req.user, req.valid.body, req));
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const token = await authService.changePassword({
    user: req.user,
    sessionId: req.sessionId,
    currentPassword,
    newPassword,
    request: req,
  });
  sendSessionCookie(res, token);
  sendSuccess(res, null);
}
