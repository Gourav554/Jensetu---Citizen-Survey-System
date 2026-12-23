import bcrypt from 'bcrypt';
import env from '../config/env.js';

const MIN_LENGTH = 12;
const MAX_BYTES = 72; // bcrypt ignores anything beyond this

export const PASSWORD_RULE =
  `Password must have at least ${MIN_LENGTH} characters, including an upper case letter, ` +
  `a lower case letter, a number and a symbol, and be no longer than ${MAX_BYTES} bytes`;

export function isStrongPassword(value) {
  return (
    typeof value === 'string' &&
    value.length >= MIN_LENGTH &&
    Buffer.byteLength(value) <= MAX_BYTES &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value)
  );
}

export const hashPassword = (plain) => bcrypt.hash(plain, env.bcryptRounds);
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);
