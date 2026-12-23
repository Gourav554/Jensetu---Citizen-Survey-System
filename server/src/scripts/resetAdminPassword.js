import env from '../config/env.js';
import { ACCOUNT_STATUS, ROLES, SESSION_END } from '../constants/enums.js';
import User from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { endAllSessions } from '../services/sessionService.js';
import runScript from './runScript.js';

// Development only: gives an existing administrator a new password and makes the account active.
// Reads SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD. Never creates or promotes an account.
await runScript(async () => {
  if (env.isProduction) throw new Error('This script does not run in production');
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD');

  const admin = await User.findOne({ email, role: ROLES.ADMINISTRATOR });
  if (!admin) throw new Error('No administrator has this email. Use npm run seed:admin for the first one');

  if (admin.status !== ACCOUNT_STATUS.ACTIVE) {
    admin.set({ status: ACCOUNT_STATUS.ACTIVE, statusReason: undefined, statusChangedAt: new Date() });
  }
  admin.password = password; // hashed by the model when saved
  await admin.save();
  await endAllSessions(admin._id, SESSION_END.PASSWORD_CHANGED);
  await recordAudit({ action: 'PASSWORD_CHANGED', entityType: 'User', entity: admin._id });
  return `Password reset for administrator ${admin.userId}. The account is ${admin.status}.`;
});
