// Convert between stored households and form values. In forms, every value is a string.

const MEMBER_FIELDS = ['fullName', 'age', 'gender', 'category', 'relationship', 'education', 'employmentCategory'];
const HOUSEHOLD_FIELDS = ['familyHeadName', 'houseNumber', 'locality', 'numberOfPeople'];

export const OPTIONS = {
  gender: ['MALE', 'FEMALE', 'OTHER'],
  category: ['GENERAL', 'OBC', 'SC', 'ST', 'OTHER', 'NOT_DISCLOSED'],
  relationship: [
    'HEAD', 'SPOUSE', 'SON', 'DAUGHTER', 'FATHER', 'MOTHER', 'BROTHER', 'SISTER', 'SON_IN_LAW',
    'DAUGHTER_IN_LAW', 'GRANDCHILD', 'GRANDPARENT', 'OTHER_RELATIVE', 'NON_RELATIVE',
  ],
  education: [
    'NOT_LITERATE', 'BELOW_PRIMARY', 'PRIMARY', 'MIDDLE', 'SECONDARY', 'HIGHER_SECONDARY',
    'DIPLOMA', 'GRADUATE', 'POSTGRADUATE', 'DOCTORATE',
  ],
  employmentCategory: ['PRIVATE', 'GOVERNMENT', 'BUSINESS', 'UNEMPLOYED', 'STUDENT', 'RETIRED', 'OTHER'],
};

const asText = (value) => (value === undefined || value === null ? '' : String(value));
const pick = (source, fields) => Object.fromEntries(fields.map((field) => [field, asText(source?.[field])]));

let lastKey = 0;

// `key` identifies the row on screen while members are added and removed; it is never sent.
export function memberToForm(member = {}) {
  lastKey += 1;
  return {
    key: lastKey,
    ...(member._id && { _id: member._id }),
    ...pick(member, MEMBER_FIELDS),
    age: asText(member.currentAge ?? member.age),
  };
}

export function memberToBody({ _id, ...member }) {
  return { ...(_id && { _id }), ...pick(member, MEMBER_FIELDS) };
}

export function householdToForm(household) {
  return {
    ...pick(household, HOUSEHOLD_FIELDS),
    surveyOfficer: household?.surveyOfficer?._id ?? '',
    members: household
      ? [...household.members].sort((a, b) => (b.relationship === 'HEAD') - (a.relationship === 'HEAD')).map(memberToForm)
      : [memberToForm({ relationship: 'HEAD' })],
  };
}

// Member 1 is always the family head: named after them, and counted in the total.
export function withHead(values) {
  const [head = memberToForm(), ...others] = values.members;
  const members = [{ ...head, fullName: values.familyHeadName, relationship: 'HEAD' }, ...others];
  return { ...values, members, numberOfPeople: String(members.length) };
}

export const householdToBody = ({ members, surveyOfficer, ...household }) => ({
  ...household,
  ...(surveyOfficer && { surveyOfficer }),
  members: members.map(memberToBody),
});
