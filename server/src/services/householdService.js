import { inTransaction } from '../config/database.js';
import { ACCOUNT_STATUS, ROLES } from '../constants/enums.js';
import { fieldError } from '../constants/fieldErrors.js';
import Citizen from '../models/Citizen.js';
import Household from '../models/Household.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { paginate } from '../utils/listing.js';
import { searchTermsFilter } from '../utils/searchTerms.js';
import { areaScope } from './areaAccess.js';
import { recordAudit } from './auditService.js';
import { commitSurvey } from './surveyCommit.js';
import { findProblems, permissionsFor } from './surveyRules.js';

const PERSON = { select: 'fullName userId', options: { withDeleted: true } };

// Values missing from a full update are cleared.
// Older fields (zone, ward, address, ownership, contact number, marital status, ...) are left as they are.
const HOUSEHOLD_FIELDS = ['familyHeadName', 'houseNumber', 'locality', 'numberOfPeople'];
const MEMBER_FIELDS = ['fullName', 'gender', 'category', 'relationship', 'education', 'employmentCategory'];
const pickAll = (values, fields) => Object.fromEntries(fields.map((field) => [field, values[field]]));

// In the order they were entered: ids are assigned in that order, whatever order they are saved in.
export const membersOf = (household) =>
  Citizen.find({ household: household._id }).sort({ _id: 1 }).select('+searchTerms');

export function applyMemberValues(member, values) {
  member.set(pickAll(values, MEMBER_FIELDS));
  // A new age replaces an older date of birth; an unchanged age leaves it alone.
  if (values.age !== member.age) {
    member.set('dateOfBirth', undefined);
    member.set('age', values.age);
  }
  return member;
}

async function findAccessible(user, id) {
  const household = await Household.findOne({ $and: [areaScope(user), { _id: id }] });
  if (!household) throw ApiError.notFound();
  return household;
}

// Loads a household for changing: checks permission, and that the person saw its latest version.
export async function findForChange(user, id, permission, revision) {
  const household = await findAccessible(user, id);
  if (!permissionsFor(user, household)[permission]) throw ApiError.forbidden();
  if (revision !== undefined && household.revision !== revision) throw ApiError.staleRecord();
  return household;
}

// An officer records their own households. An administrator chooses the officer.
function setOfficer(user, household, officerId) {
  if (user.role !== ROLES.ADMINISTRATOR) {
    if (household.isNew) household.surveyOfficer = user._id;
    return;
  }
  household.surveyOfficer = officerId ?? household.surveyOfficer;
  if (!household.surveyOfficer) throw ApiError.invalidFields([fieldError('surveyOfficer', 'REQUIRED')]);
}

export function listOfficers() {
  const { ACTIVE, INACTIVE } = ACCOUNT_STATUS;
  return User.find({ role: ROLES.USER, status: { $in: [ACTIVE, INACTIVE] } })
    .sort({ fullName: 1 })
    .select('fullName userId status');
}

const SORTS = {
  recent: { updatedAt: -1, _id: -1 },
  newest: { surveyDate: -1, _id: -1 },
  oldest: { surveyDate: 1, _id: 1 },
  name: { familyHeadName: 1, _id: 1 },
};

export function listHouseholds(user, query) {
  const { search, officer, sort = 'recent', page, limit } = query;
  const filter = {
    $and: [areaScope(user), officer ? { surveyOfficer: officer } : {}, searchTermsFilter(search)],
  };
  return paginate(Household, filter, {
    page,
    limit,
    sort: SORTS[sort],
    select: 'householdId familyHeadName houseNumber locality numberOfPeople surveyOfficer surveyDate updatedAt revision',
    populate: [{ path: 'surveyOfficer', ...PERSON }],
  });
}

export async function getHousehold(user, id) {
  const household = await findAccessible(user, id);
  const members = await membersOf(household);
  const permissions = permissionsFor(user, household);
  await household.populate([{ path: 'surveyOfficer', ...PERSON }]);
  return { ...household.toJSON(), members, permissions, problems: findProblems(household, members) };
}

// The head is Member 1 and carries the family head's name; the total counts every member.
function withHead(values, inputs) {
  const head = inputs.find((input) => input.relationship === 'HEAD');
  // Missing or extra heads are reported by findProblems when the household is saved.
  const members = head ? [{ ...head, fullName: values.familyHeadName }, ...inputs.filter((input) => input !== head)] : inputs;
  return { values: { ...values, numberOfPeople: members.length }, inputs: members };
}

export async function createHousehold({ members: given, surveyOfficer, ...rest }, { user, request }) {
  const { values, inputs } = withHead(rest, given);
  const household = new Household(pickAll(values, HOUSEHOLD_FIELDS));
  setOfficer(user, household, surveyOfficer);
  const members = inputs.map(({ _id, ...input }, index) => {
    if (_id) throw ApiError.invalidFields([fieldError('members.' + index, 'INVALID')]);
    return applyMemberValues(new Citizen({ household: household._id }), input);
  });
  await commitSurvey({ household, members, user, request, action: 'HOUSEHOLD_CREATED' });
  return getHousehold(user, household._id);
}

// Replaces the household's details and its member list.
export async function updateHousehold(id, { revision, members: given, surveyOfficer, ...rest }, { user, request }) {
  const { values, inputs } = withHead(rest, given);
  const household = await findForChange(user, id, 'edit', revision);
  household.set(pickAll(values, HOUSEHOLD_FIELDS));
  setOfficer(user, household, surveyOfficer);

  const existing = new Map((await membersOf(household)).map((member) => [member.id, member]));
  const members = inputs.map(({ _id, ...input }, index) => {
    const member = _id ? existing.get(_id) : new Citizen({ household: household._id });
    // Unknown, already used, or a member of some other household.
    if (!member) throw ApiError.invalidFields([fieldError(`members.${index}`, 'INVALID')]);
    existing.delete(_id);
    return applyMemberValues(member, input);
  });
  await commitSurvey({
    household,
    members,
    removed: [...existing.values()],
    user,
    request,
    action: 'HOUSEHOLD_UPDATED',
  });
  return getHousehold(user, id);
}

export async function deleteHousehold(id, { user, request }) {
  const household = await findForChange(user, id, 'remove');
  await inTransaction(async (session) => {
    await household.softDelete(user._id, { session });
    await Citizen.updateMany(
      { household: household._id },
      { isDeleted: true, deletedAt: household.deletedAt, deletedBy: user._id, deletedWithHousehold: true },
      { session },
    );
    await recordAudit(
      { actor: user, action: 'HOUSEHOLD_DELETED', entityType: 'Household', entity: household._id, request },
      { session },
    );
  });
}
