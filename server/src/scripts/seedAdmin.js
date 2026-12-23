import mongoose from 'mongoose';
import { seedAdministrator } from '../services/adminSeedService.js';
import runScript from './runScript.js';

await runScript(async () => {
  // The unique email index must exist before the account does.
  await mongoose.model('User').createIndexes();
  const { created, userId } = await seedAdministrator({
    fullName: process.env.SEED_ADMIN_NAME,
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
  });
  return created
    ? `Administrator ${userId} created. Remove SEED_ADMIN_PASSWORD from server/.env now.`
    : 'An administrator already exists. Nothing was changed.';
});
