import { ACCOUNT_STATUS, ROLES } from '../../src/constants/enums.js';
import { Citizen, Household, User } from '../../src/models/index.js';

// Obviously artificial values; no real person's details.
export const TEST_PASSWORD = 'Test-Password-123';

let sequence = 0;
const next = () => (sequence += 1);

export const createUser = (overrides) =>
  User.create({
    fullName: 'Test Officer',
    email: `officer${next()}@example.test`,
    password: TEST_PASSWORD,
    role: ROLES.USER,
    status: ACCOUNT_STATUS.ACTIVE,
    ...overrides,
  });

export async function householdInput(overrides) {
  const officer = await createUser();
  return {
    familyHeadName: 'Test Head',
    houseNumber: `T-${next()}`,
    locality: 'Test Locality',
    numberOfPeople: 3,
    surveyOfficer: officer._id,
    ...overrides,
  };
}

export const createHousehold = async (overrides) => Household.create(await householdInput(overrides));

export const citizenInput = (household, overrides) => ({
  household,
  fullName: 'Test Citizen',
  age: 30,
  gender: 'FEMALE',
  relationship: 'HEAD',
  education: 'GRADUATE',
  employmentCategory: 'PRIVATE',
  ...overrides,
});

export const createCitizen = (household, overrides) =>
  Citizen.create(citizenInput(household, overrides));
