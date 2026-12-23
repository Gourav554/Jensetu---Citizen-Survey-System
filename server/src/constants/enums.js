// Stored values. Display labels live in client/src/i18n/locales under "enums".

export const ROLES = Object.freeze({
  ADMINISTRATOR: 'ADMINISTRATOR',
  USER: 'USER', // Survey Officer
});

export const ACCOUNT_STATUS = Object.freeze({
  PENDING: 'PENDING', // registered, waiting for an administrator
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  INACTIVE: 'INACTIVE',
});

export const OWNERSHIP = Object.freeze({
  OWNED: 'OWNED',
  RENTED: 'RENTED',
  OTHER: 'OTHER',
});

export const GENDER = Object.freeze({
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
});

// Relationship to the family head.
export const RELATIONSHIP = Object.freeze({
  HEAD: 'HEAD',
  SPOUSE: 'SPOUSE',
  SON: 'SON',
  DAUGHTER: 'DAUGHTER',
  FATHER: 'FATHER',
  MOTHER: 'MOTHER',
  BROTHER: 'BROTHER',
  SISTER: 'SISTER',
  SON_IN_LAW: 'SON_IN_LAW',
  DAUGHTER_IN_LAW: 'DAUGHTER_IN_LAW',
  GRANDCHILD: 'GRANDCHILD',
  GRANDPARENT: 'GRANDPARENT',
  OTHER_RELATIVE: 'OTHER_RELATIVE',
  NON_RELATIVE: 'NON_RELATIVE',
});

export const MARITAL_STATUS = Object.freeze({
  NEVER_MARRIED: 'NEVER_MARRIED',
  MARRIED: 'MARRIED',
  WIDOWED: 'WIDOWED',
  DIVORCED: 'DIVORCED',
  SEPARATED: 'SEPARATED',
});

export const EDUCATION = Object.freeze({
  NOT_LITERATE: 'NOT_LITERATE',
  BELOW_PRIMARY: 'BELOW_PRIMARY',
  PRIMARY: 'PRIMARY',
  MIDDLE: 'MIDDLE',
  SECONDARY: 'SECONDARY',
  HIGHER_SECONDARY: 'HIGHER_SECONDARY',
  DIPLOMA: 'DIPLOMA',
  GRADUATE: 'GRADUATE',
  POSTGRADUATE: 'POSTGRADUATE',
  DOCTORATE: 'DOCTORATE',
});

export const EMPLOYMENT_CATEGORY = Object.freeze({
  PRIVATE: 'PRIVATE',
  BUSINESS: 'BUSINESS',
  GOVERNMENT: 'GOVERNMENT',
  UNEMPLOYED: 'UNEMPLOYED',
  STUDENT: 'STUDENT',
  RETIRED: 'RETIRED',
  OTHER: 'OTHER', // Other / not applicable
});

// Optional social category of a citizen.
export const CATEGORY = Object.freeze({
  GENERAL: 'GENERAL',
  OBC: 'OBC',
  SC: 'SC',
  ST: 'ST',
  OTHER: 'OTHER',
  NOT_DISCLOSED: 'NOT_DISCLOSED',
});

export const RESIDENTIAL_STATUS = Object.freeze({
  PERMANENT: 'PERMANENT',
  TEMPORARY: 'TEMPORARY',
  LIVING_ELSEWHERE: 'LIVING_ELSEWHERE',
});

const asEnum = (...values) => Object.freeze(Object.fromEntries(values.map((value) => [value, value])));

// Everything the audit log records. The model refuses any other action.
export const AUDIT_ACTION = asEnum(
  'ADMINISTRATOR_SEEDED',
  'USER_REGISTERED', 'USER_APPROVED', 'USER_REJECTED', 'USER_ACTIVATED', 'USER_DEACTIVATED',
  'PROFILE_UPDATED', 'PASSWORD_CHANGED',
  'HOUSEHOLD_CREATED', 'HOUSEHOLD_UPDATED', 'HOUSEHOLD_DELETED',
  'CITIZEN_CREATED', 'CITIZEN_UPDATED', 'CITIZEN_DELETED',
);

export const AUDIT_ENTITY = asEnum('User', 'Household', 'Citizen');

export const LOGIN_STATUS = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
});

export const LOGIN_FAILURE = Object.freeze({
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  WRONG_PORTAL: 'WRONG_PORTAL', // correct password, but the login page for the other role
  ACCOUNT_PENDING: 'ACCOUNT_PENDING',
  ACCOUNT_REJECTED: 'ACCOUNT_REJECTED',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
});

export const SESSION_END = Object.freeze({
  LOGOUT: 'LOGOUT',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  ACCOUNT_DEACTIVATED: 'ACCOUNT_DEACTIVATED',
});

export const LANGUAGES = Object.freeze(['en', 'hi']);

// Enums the interface shows to people; a client test checks each has a label in every language.
export const LABELLED_ENUMS = Object.freeze({
  role: ROLES,
  accountStatus: ACCOUNT_STATUS,
  gender: GENDER,
  category: CATEGORY,
  relationship: RELATIONSHIP,
  education: EDUCATION,
  employmentCategory: EMPLOYMENT_CATEGORY,
});
