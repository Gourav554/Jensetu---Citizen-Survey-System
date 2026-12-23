import { z } from 'zod';
import { LANGUAGES } from '../constants/enums.js';
import { atLeastOneField, email, existingPassword, newPassword, phone, requiredText } from './common.js';

const passwordsMatch = (field) => [
  (value) => value[field] === value.confirmPassword,
  { path: ['confirmPassword'], error: 'PASSWORD_MISMATCH' },
];

// Strict: a request that also sends role or status is refused.
export const registerBody = z
  .strictObject({
    fullName: requiredText(100),
    email,
    phone,
    password: newPassword,
    confirmPassword: z.string('REQUIRED').min(1, 'REQUIRED'),
    preferredLanguage: z.enum(LANGUAGES).optional(),
  })
  .refine(...passwordsMatch('password'));

export const loginBody = z.strictObject({ email, password: existingPassword });

export const profileBody = atLeastOneField(
  z.strictObject({
    fullName: requiredText(100).optional(),
    phone: phone.optional(),
    preferredLanguage: z.enum(LANGUAGES).optional(),
  }),
);

export const passwordBody = z
  .strictObject({
    currentPassword: existingPassword,
    newPassword,
    confirmPassword: z.string('REQUIRED').min(1, 'REQUIRED'),
  })
  .refine(...passwordsMatch('newPassword'));
