import { randomUUID } from 'node:crypto';
import {
  ACCOUNT_STATUS,
  LOGIN_FAILURE,
  LOGIN_STATUS,
  ROLES,
  SESSION_END,
} from '../constants/enums.js';
import { fieldError } from '../constants/fieldErrors.js';
import LoginHistory from '../models/LoginHistory.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { userAgentOf } from '../utils/request.js';
import { signAccessToken } from '../utils/token.js';
import { recordAudit } from './auditService.js';
import { endAllSessions, startSession } from './sessionService.js';

// Compared against when no account matches, so the response time does not reveal which emails exist.
const unknownAccountHash = hashPassword(randomUUID());

const OWN_FIELDS = [
  'userId', 'fullName', 'email', 'phone', 'role', 'status', 'preferredLanguage', 'lastLoginAt', 'createdAt',
];

// What people may see about their own account.
export const ownProfile = (user) =>
  Object.fromEntries(OWN_FIELDS.map((field) => [field, user[field]]));

export async function register({ fullName, email, phone, password, preferredLanguage }, request) {
  const user = await User.create({
    fullName,
    email,
    phone,
    password,
    preferredLanguage,
    role: ROLES.USER,
    status: ACCOUNT_STATUS.PENDING,
  });
  await recordAudit({
    actor: user,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entity: user._id,
    request,
  });
  return { status: user.status };
}

export async function login({ email, password }, role, request) {
  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = await verifyPassword(password, user?.password ?? (await unknownAccountHash));

  const fail = async (failureReason, error) => {
    await LoginHistory.create({
      user: user?._id,
      email,
      status: LOGIN_STATUS.FAILED,
      failureReason,
      ipAddress: request.ip,
      userAgent: userAgentOf(request),
    });
    throw error;
  };
  const invalidCredentials = () =>
    new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is not correct');

  if (!user || !passwordMatches) {
    await fail(LOGIN_FAILURE.INVALID_CREDENTIALS, invalidCredentials());
  }
  if (user.role !== role) await fail(LOGIN_FAILURE.WRONG_PORTAL, invalidCredentials());
  // Told only to someone who knows the password.
  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    await fail(LOGIN_FAILURE[`ACCOUNT_${user.status}`], ApiError.accountBlocked(user.status));
  }

  const token = await startSession(user, request);
  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: user.lastLoginAt });
  return { token, profile: ownProfile(user) };
}

export async function updateOwnProfile(user, changes, request) {
  user.set(changes);
  const fields = user.modifiedPaths();
  await user.save();
  // A language switch is a display choice, not worth an audit entry. Values are left out: they are personal.
  const audited = fields.filter((field) => field !== 'preferredLanguage');
  if (audited.length > 0) {
    await recordAudit({
      actor: user,
      action: 'PROFILE_UPDATED',
      entityType: 'User',
      entity: user._id,
      changes: { fields: audited },
      request,
    });
  }
  return ownProfile(user);
}

// Signs out every other device and returns a fresh token for this one.
export async function changePassword({ user, sessionId, currentPassword, newPassword, request }) {
  const account = await User.findById(user._id).select('+password');
  if (!(await account.checkPassword(currentPassword))) {
    throw ApiError.invalidFields([fieldError('currentPassword', 'WRONG_PASSWORD')]);
  }
  if (currentPassword === newPassword) {
    throw ApiError.invalidFields([fieldError('newPassword', 'SAME_PASSWORD')]);
  }
  account.password = newPassword;
  await account.save();
  await endAllSessions(account._id, SESSION_END.PASSWORD_CHANGED, { except: sessionId });
  await recordAudit({
    actor: account,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entity: account._id,
    request,
  });
  return signAccessToken(account._id, sessionId);
}
