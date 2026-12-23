import { ACCOUNT_STATUS, ROLES } from '../constants/enums.js';
import User from '../models/User.js';
import { recordAudit } from './auditService.js';

// Creates the first administrator. Does nothing once one exists, so it can be run again safely.
export async function seedAdministrator({ fullName, email, password }) {
  const existing = await User.exists({ role: ROLES.ADMINISTRATOR });
  if (existing) return { created: false };

  const settings = {
    SEED_ADMIN_NAME: fullName,
    SEED_ADMIN_EMAIL: email,
    SEED_ADMIN_PASSWORD: password,
  };
  const missing = Object.keys(settings).filter((name) => !settings[name]?.trim());
  if (missing.length > 0) throw new Error(`Set ${missing.join(', ')} in server/.env`);

  // An existing account is never promoted or overwritten.
  const taken = await User.exists({ email: email.trim().toLowerCase() }).setOptions({
    withDeleted: true,
  });
  if (taken) throw new Error('SEED_ADMIN_EMAIL already belongs to another account');

  const admin = await User.create({
    fullName,
    email,
    password,
    role: ROLES.ADMINISTRATOR,
    status: ACCOUNT_STATUS.ACTIVE,
  });
  await recordAudit({ action: 'ADMINISTRATOR_SEEDED', entityType: 'User', entity: admin._id });
  return { created: true, userId: admin.userId };
}
