import Citizen from '../models/Citizen.js';
import ApiError from '../utils/ApiError.js';
import { paginate } from '../utils/listing.js';
import { searchTermsFilter } from '../utils/searchTerms.js';
import { areaScope } from './areaAccess.js';
import { applyMemberValues, findForChange, membersOf } from './householdService.js';
import { commitSurvey, keepCountInStep } from './surveyCommit.js';
import { permissionsFor } from './surveyRules.js';

const HOUSEHOLD = {
  path: 'household',
  select: 'householdId familyHeadName houseNumber locality numberOfPeople surveyOfficer revision',
};

const SORTS = {
  name: { fullName: 1, _id: 1 },
  nameDescending: { fullName: -1, _id: -1 },
  youngest: { ageBasis: -1, _id: -1 },
  eldest: { ageBasis: 1, _id: 1 },
  newest: { surveyDate: -1, _id: -1 },
};

export function listCitizens(user, query) {
  const { search, employmentCategory, education, officer, household, sort = 'name', page, limit } = query;
  const exact = { employmentCategory, education, surveyOfficer: officer, household };
  const filter = {
    $and: [
      areaScope(user),
      Object.fromEntries(Object.entries(exact).filter(([, value]) => value)),
      searchTermsFilter(search),
    ],
  };
  return paginate(Citizen, filter, {
    page,
    limit,
    sort: SORTS[sort],
    populate: [
      { path: 'household', select: 'householdId familyHeadName houseNumber locality' },
      { path: 'surveyOfficer', select: 'fullName', options: { withDeleted: true } },
    ],
  });
}

async function findCitizen(user, id) {
  const citizen = await Citizen.findOne({ $and: [areaScope(user), { _id: id }] });
  if (!citizen) throw ApiError.notFound();
  return citizen;
}

export async function getCitizen(user, id) {
  const citizen = await findCitizen(user, id);
  await citizen.populate([HOUSEHOLD]);
  return { ...citizen.toJSON(), permissions: permissionsFor(user, citizen.household) };
}

export async function addCitizen(householdId, { revision, ...values }, { user, request }) {
  const household = await findForChange(user, householdId, 'edit', revision);
  const members = await membersOf(household);
  const citizen = applyMemberValues(new Citizen({ household: household._id }), values);
  keepCountInStep(household, members.length, members.length + 1);
  await commitSurvey({
    household,
    members: [...members, citizen],
    user,
    request,
    action: 'CITIZEN_CREATED',
    entity: citizen,
  });
  return getCitizen(user, citizen._id);
}

// Loads a citizen among their whole household, because the household's rules apply to any change.
async function loadForChange(user, id, revision) {
  const { household: householdId } = await findCitizen(user, id);
  const household = await findForChange(user, householdId, 'edit', revision);
  const members = await membersOf(household);
  return { household, members, citizen: members.find((member) => member.id === id) };
}

export async function updateCitizen(id, { revision, ...values }, { user, request }) {
  const { household, members, citizen } = await loadForChange(user, id, revision);
  applyMemberValues(citizen, values);
  await commitSurvey({ household, members, user, request, action: 'CITIZEN_UPDATED', entity: citizen });
  return getCitizen(user, id);
}

export async function deleteCitizen(id, { user, request }) {
  const { household, members, citizen } = await loadForChange(user, id);
  keepCountInStep(household, members.length, members.length - 1);
  await commitSurvey({
    household,
    members: members.filter((member) => member !== citizen),
    removed: [citizen],
    user,
    request,
    action: 'CITIZEN_DELETED',
    entity: citizen,
  });
}
