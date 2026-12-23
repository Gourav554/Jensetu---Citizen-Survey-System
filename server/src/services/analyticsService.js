import { ACCOUNT_STATUS, EDUCATION, EMPLOYMENT_CATEGORY, ROLES } from '../constants/enums.js';
import Citizen from '../models/Citizen.js';
import Household from '../models/Household.js';
import User from '../models/User.js';
import { areaScope } from './areaAccess.js';

// Every figure is counted from the records when asked for. Deleted records are never included.

const tally = (groups, values) => {
  const counts = Object.fromEntries(Object.values(values).map((value) => [value, 0]));
  for (const { _id, count } of groups) if (_id in counts) counts[_id] += count;
  return counts;
};
const countBy = (field) => [{ $group: { _id: field, count: { $sum: 1 } } }];

async function officerSummary() {
  const [officers, citizens, households] = await Promise.all([
    User.find({ role: ROLES.USER }).select('fullName userId status').sort({ fullName: 1 }).lean(),
    Citizen.aggregate(countBy('$surveyOfficer')),
    Household.aggregate(countBy('$surveyOfficer')),
  ]);
  const of = (groups, id) => groups.find(({ _id }) => String(_id) === String(id))?.count ?? 0;
  const status = (value) => officers.filter((officer) => officer.status === value).length;
  return {
    total: officers.length,
    pending: status(ACCOUNT_STATUS.PENDING),
    active: status(ACCOUNT_STATUS.ACTIVE),
    inactive: status(ACCOUNT_STATUS.INACTIVE),
    rejected: status(ACCOUNT_STATUS.REJECTED),
    list: officers.map(({ _id, fullName, userId, status: accountStatus }) => ({
      _id: String(_id),
      fullName,
      userId,
      status: accountStatus,
      citizens: of(citizens, _id),
      households: of(households, _id),
    })),
  };
}

export async function getOverview(user) {
  const scope = areaScope(user);
  const isAdministrator = user.role === ROLES.ADMINISTRATOR;
  const [people, households, officers] = await Promise.all([
    Citizen.aggregate([
      { $match: scope },
      {
        $facet: {
          total: [{ $count: 'count' }],
          employment: countBy('$employmentCategory'),
          education: countBy('$education'),
        },
      },
    ]),
    Household.countDocuments(scope),
    isAdministrator ? officerSummary() : undefined,
  ]);
  const [{ total, employment, education }] = people;
  return {
    citizens: total[0]?.count ?? 0,
    households,
    employment: tally(employment, EMPLOYMENT_CATEGORY),
    education: tally(education, EDUCATION),
    ...(officers && { officers }),
  };
}
