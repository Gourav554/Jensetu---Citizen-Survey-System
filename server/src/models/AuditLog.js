import mongoose from 'mongoose';
import { AUDIT_ACTION, AUDIT_ENTITY, ROLES } from '../constants/enums.js';
import cleanJson from './plugins/cleanJson.js';

const { ObjectId, Mixed } = mongoose.Schema.Types;

// Append-only, so it has no soft-delete fields and rejects changes made through this model.
const auditLogSchema = new mongoose.Schema(
  {
    // Empty for actions by the system itself, such as the administrator seed.
    actor: { type: ObjectId, ref: 'User', default: null },
    actorRole: { type: String, enum: [...Object.values(ROLES), 'SYSTEM'], required: true },
    action: { type: String, required: true, enum: Object.values(AUDIT_ACTION) },
    entityType: { type: String, required: true, enum: Object.values(AUDIT_ENTITY) },
    // Empty for an exported report, which is not a stored record.
    entity: { type: ObjectId },
    // { field: { from, to } }. Never include passwords or tokens.
    changes: { type: Mixed },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 512 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.plugin(cleanJson);

auditLogSchema.index({ createdAt: -1, _id: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1, _id: -1 });
auditLogSchema.index({ entityType: 1, entity: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1, _id: -1 });

function refuse() {
  throw new Error('Audit log entries cannot be changed or deleted');
}

auditLogSchema.pre('save', function allowOnlyNew() {
  if (!this.isNew) refuse();
});
auditLogSchema.pre(
  [
    'updateOne',
    'updateMany',
    'replaceOne',
    'findOneAndUpdate',
    'findOneAndReplace',
    'findOneAndDelete',
    'deleteOne',
    'deleteMany',
  ],
  { query: true, document: true },
  refuse,
);

export default mongoose.model('AuditLog', auditLogSchema);
