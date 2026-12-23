import AuditLog from '../models/AuditLog.js';
import { userAgentOf } from '../utils/request.js';

// Pass a session to record the entry in the same transaction as the change.
export async function recordAudit(
  { actor, action, entityType, entity, changes, request },
  { session } = {},
) {
  const entry = new AuditLog({
    actor: actor?._id,
    actorRole: actor?.role ?? 'SYSTEM',
    action,
    entityType,
    entity,
    changes,
    ipAddress: request?.ip,
    userAgent: userAgentOf(request),
  });
  return entry.save({ session });
}
