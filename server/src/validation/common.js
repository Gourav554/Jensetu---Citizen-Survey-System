import mongoose from 'mongoose';
import { z } from 'zod';
import { isStrongPassword } from '../utils/password.js';
import { isEmail, isMobileNumber, normalizeMobileNumber } from '../utils/validators.js';

// Messages are codes from constants/fieldErrors.js.

export const requiredText = (max) =>
  z.string('REQUIRED').trim().min(1, 'REQUIRED').max(max, 'TOO_LONG');
export const optionalText = (max) => z.string('INVALID').trim().max(max, 'TOO_LONG').optional();

export const email = requiredText(254).toLowerCase().refine(isEmail, 'INVALID_EMAIL');
export const phone = requiredText(20)
  .transform(normalizeMobileNumber)
  .refine(isMobileNumber, 'INVALID_PHONE');
export const newPassword = z
  .string('REQUIRED')
  .min(1, 'REQUIRED')
  .refine(isStrongPassword, 'WEAK_PASSWORD');
export const existingPassword = z.string('REQUIRED').min(1, 'REQUIRED').max(200, 'TOO_LONG');

export const objectId = z.string('REQUIRED').refine(mongoose.isObjectIdOrHexString, 'INVALID');
export const idParams = z.object({ id: objectId });

export const listQuery = (fields = {}, { maxLimit = 100 } = {}) =>
  z.object({
    page: z.coerce.number().int().min(1).max(100_000).default(1),
    limit: z.coerce.number().int().min(1).max(maxLimit).default(20),
    search: z.string('INVALID').trim().max(100, 'TOO_LONG').default(''),
    ...fields,
  });

export const atLeastOneField = (schema) =>
  schema.refine((value) => Object.keys(value).length > 0, 'REQUIRED');
