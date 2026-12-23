import { ACCOUNT_STATUS, ROLES, SESSION_END } from '../constants/enums.js';
import Citizen from '../models/Citizen.js';
import Household from '../models/Household.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { paginate, searchFilter } from '../utils/listing.js';
import { recordAudit } from './auditService.js';
import { endAllSessions } from './sessionService.js';

const { PENDING, ACTIVE, REJECTED, INACTIVE } = ACCOUNT_STATUS;

const STATUS_ACTIONS = {
  APPROVE: { from: [PENDING, REJECTED], to: ACTIVE, audit: 'USER_APPROVED' },
  REJECT: { from: [PENDING], to: REJECTED, audit: 'USER_REJECTED' },
  DEACTIVATE: { from: [ACTIVE], to: INACTIVE, audit: 'USER_DEACTIVATED' },
  ACTIVATE: { from: [INACTIVE], to: ACTIVE, audit: 'USER_ACTIVATED' },
};

// Everything here is limited to survey officers, so no administrator can be changed or locked out.
const managed = (id) => ({ _id: id, role: ROLES.USER });

const statusConflict = () =>
  new ApiError(409, 'STATUS_CONFLICT', 'The account status does not allow this. Reload and try again');

async function findManagedUser(id) {
  const user = await User.findOne(managed(id));
  if (!user) throw ApiError.notFound();
  return user;
}

export function listUsers({ search, status, page, limit }) {
  const filter = {
    role: ROLES.USER,
    ...(status && { status }),
    ...searchFilter(search, ['fullName', 'email', 'phone', 'userId']),
  };
  return paginate(User, filter, {
    page,
    limit,
    sort: { createdAt: -1, _id: -1 },
    select: 'userId fullName email phone status createdAt lastLoginAt',
  });
}

export async function getUser(id) {
  const user = await User.findOne(managed(id)).populate({
    path: 'statusChangedBy',
    select: 'fullName',
    options: { withDeleted: true },
  });
  if (!user) throw ApiError.notFound();
  const [households, citizens] = await Promise.all([
    Household.countDocuments({ surveyOfficer: user._id }),
    Citizen.countDocuments({ surveyOfficer: user._id }),
  ]);
  return { ...user.toJSON(), households, citizens };
}

export async function changeStatus(id, { action, reason }, { user: administrator, request }) {
  const { from, to, audit } = STATUS_ACTIONS[action];
  // One conditional update, so two administrators acting at once cannot both succeed.
  const before = await User.findOneAndUpdate(
    { ...managed(id), status: { $in: from } },
    {
      status: to,
      statusReason: reason ?? '',
      statusChangedAt: new Date(),
      statusChangedBy: administrator._id,
    },
    { returnDocument: 'before' },
  );
  if (!before) {
    await findManagedUser(id);
    throw statusConflict();
  }
  // The status already blocks every request. This stops old sessions reviving on reactivation.
  if (to === INACTIVE) await endAllSessions(id, SESSION_END.ACCOUNT_DEACTIVATED);
  await recordAudit({
    actor: administrator,
    action: audit,
    entityType: 'User',
    entity: id,
    changes: { status: { from: before.status, to }, ...(reason && { reason: { to: reason } }) },
    request,
  });
  return getUser(id);
}
