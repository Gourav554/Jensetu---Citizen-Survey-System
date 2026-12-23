import { inTransaction } from '../config/database.js';
import { RELATIONSHIP } from '../constants/enums.js';
import ApiError from '../utils/ApiError.js';
import { searchTermsFor } from '../utils/searchTerms.js';
import { recordAudit } from './auditService.js';
import { applyDuplicateRules } from './duplicateHouseholds.js';
import { findProblems } from './surveyRules.js';

const isHead = (member) => member.relationship === RELATIONSHIP.HEAD;

// Keeps the declared size right when one member is added or removed outside the full form.
export function keepCountInStep(household, before, after) {
  if (household.numberOfPeople === before) household.numberOfPeople = after;
}

// People are found by their household's details, and households by the people in them.
export function applySearchTerms(household, members) {
  const { householdId, familyHeadName, houseNumber, locality } = household;
  const people = members.flatMap((member) => [member.fullName, member.citizenId]);
  household.searchTerms = searchTermsFor([householdId, familyHeadName, locality, ...people], [houseNumber]);
  for (const member of members) {
    member.searchTerms = searchTermsFor(
      [member.fullName, member.citizenId, member.occupation, householdId, familyHeadName, locality],
      [houseNumber],
    );
  }
}

// The single way to save a household with its members. Callers load the documents, change them in
// memory and pass them here; `members` is the complete list as it should be afterwards.
// Everything is checked before the first write, and the household is written first: if somebody
// else saved it meanwhile, its revision check fails and no member is touched.
export async function commitSurvey({ household, members, removed = [], user, request, action, entity }) {
  const isNewHousehold = household.isNew;
  const householdFields = household.directModifiedPaths();
  const added = members.filter((member) => member.isNew || member.isModified('isDeleted'));
  const changed = members.filter((member) => !added.includes(member) && member.isModified());
  const membersDiffer = added.length + changed.length + removed.length > 0;
  if (!isNewHousehold && householdFields.length === 0 && !membersDiffer) return;

  // A saved household is always complete.
  household.completedAt ??= new Date();

  const problems = findProblems(household, members);
  if (problems.length > 0) throw ApiError.invalidFields(problems);

  await household.validate(); // also assigns the household ID, which the next step needs
  await applyDuplicateRules(household);
  for (const member of members) {
    member.$locals.household = household;
    if (member.isNew) member.createdBy = user._id;
    else if (member.isModified()) member.updatedBy = user._id;
    await member.validate();
  }
  applySearchTerms(household, members);

  // The outgoing head is written before the incoming one, so two heads never exist at once.
  const inOrder = [...members.filter((m) => !isHead(m)), ...members.filter(isHead)];

  await inTransaction(async (session) => {
    if (!isNewHousehold) household.increment();
    await household.save({ session });
    for (const member of removed) await member.softDelete(user._id, { session });
    for (const member of inOrder) {
      if (member.isNew || member.isModified()) await member.save({ session });
    }
    await recordAudit(
      {
        actor: user,
        action,
        entityType: entity ? 'Citizen' : 'Household',
        entity: entity?._id ?? household._id,
        // Names of fields and record ids only: the values are personal details.
        changes: isNewHousehold
          ? { members: { added: added.map((m) => m.citizenId) } }
          : {
              fields: householdFields,
              members: {
                added: added.map((m) => m.citizenId),
                changed: changed.map((m) => m.citizenId),
                removed: removed.map((m) => m.citizenId),
              },
            },
        request,
      },
      { session },
    );
  });
}
