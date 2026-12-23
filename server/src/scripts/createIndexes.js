import mongoose from 'mongoose';
import runScript from './runScript.js';

// Indexes of earlier versions that the current ones replace. Any other index is left alone.
const REPLACED = {
  Household: ['updatedAt_-1', 'surveyDate_-1', 'completedAt_1'],
  Citizen: ['surveyDate_-1', 'ageBasis_1'],
  AuditLog: ['createdAt_-1', 'actor_1_createdAt_-1', 'action_1_createdAt_-1'],
  LoginHistory: ['createdAt_-1'],
};

// Adds missing indexes, then drops replaced ones. Safe to run more than once.
await runScript(async () => {
  const names = mongoose.modelNames();
  for (const name of names) {
    const model = mongoose.model(name);
    await model.createIndexes();
    for (const index of REPLACED[name] ?? []) {
      if (await model.collection.indexExists(index)) await model.collection.dropIndex(index);
    }
  }
  return `Indexes are ready for ${names.length} models.`;
});
