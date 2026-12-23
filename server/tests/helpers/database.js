import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import * as models from '../../src/models/index.js';

export async function startDatabase() {
  await connectDatabase();
  await Promise.all(Object.values(models).map((model) => model.init()));
}

export async function stopDatabase() {
  // Only ever drops the throwaway database named in helpers/env.js.
  if (mongoose.connection.name?.startsWith('jansetu_test_')) {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
}
