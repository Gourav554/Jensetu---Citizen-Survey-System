import { RELATIONSHIP, ROLES } from '../constants/enums.js';
import { fieldError } from '../constants/fieldErrors.js';

const isAdministrator = (user) => user.role === ROLES.ADMINISTRATOR;
const isOwner = (user, household) =>
  String(household.surveyOfficer?._id ?? household.surveyOfficer) === user.id;

// Assumes the household is already inside the person's scope: an officer may change their own.
export function permissionsFor(user, household) {
  const allowed = isAdministrator(user) || isOwner(user, household);
  return { edit: allowed, remove: allowed };
}

const HOUSEHOLD_REQUIRED = ['familyHeadName', 'houseNumber', 'locality', 'numberOfPeople'];
const MEMBER_REQUIRED = ['fullName', 'gender', 'relationship', 'education', 'employmentCategory'];
const isBlank = (value) => value === undefined || value === null || value === '';
const missing = (record, fields) => fields.filter((field) => isBlank(record[field]));

export function headProblems(members) {
  return members
    .map((member, index) => ({ member, index }))
    .filter(({ member }) => member.relationship === RELATIONSHIP.HEAD)
    .slice(1)
    .map(({ index }) => fieldError(`members.${index}.relationship`, 'MULTIPLE_HEADS'));
}

// Everything that must be put right before a household can be saved.
export function findProblems(household, members) {
  const problems = missing(household, HOUSEHOLD_REQUIRED).map((field) => fieldError(field, 'REQUIRED'));
  members.forEach((member, index) => {
    const fields = missing(member, MEMBER_REQUIRED);
    if (isBlank(member.age) && isBlank(member.dateOfBirth)) fields.push('age');
    problems.push(...fields.map((field) => fieldError(`members.${index}.${field}`, 'REQUIRED')));
  });
  if (!members.some((member) => member.relationship === RELATIONSHIP.HEAD)) {
    problems.push(fieldError('members', 'HEAD_REQUIRED'));
  }
  if (!isBlank(household.numberOfPeople) && household.numberOfPeople !== members.length) {
    problems.push(fieldError('numberOfPeople', 'COUNT_MISMATCH'));
  }
  return [...problems, ...headProblems(members)];
}
