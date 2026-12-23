// Codes sent with field errors. The client translates them from "fieldErrors" in its locale files.
export const FIELD_ERRORS = Object.freeze({
  REQUIRED: 'This field is required',
  INVALID: 'This value is not valid',
  TOO_LONG: 'This value is too long',
  INVALID_EMAIL: 'Enter a valid email address',
  INVALID_PHONE: 'Enter a valid 10-digit mobile number',
  WEAK_PASSWORD: 'Use 12 or more characters with upper and lower case letters, a number and a symbol',
  PASSWORD_MISMATCH: 'The passwords do not match',
  WRONG_PASSWORD: 'The current password is not correct',
  SAME_PASSWORD: 'Choose a password different from the current one',
  IN_USE: 'This value is already in use',
  COUNT_MISMATCH: 'The number of people does not match the members recorded',
  HEAD_REQUIRED: 'Record the family head as a member',
  MULTIPLE_HEADS: 'Only one member can be the family head',
  UNKNOWN_FIELD: 'This field is not accepted',
});

export const fieldError = (field, code) => ({ field, code, message: FIELD_ERRORS[code] });
