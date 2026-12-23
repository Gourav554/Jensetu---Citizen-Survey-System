import { z } from 'zod';
import {
  CATEGORY,
  EDUCATION,
  EMPLOYMENT_CATEGORY,
  GENDER,
  RELATIONSHIP,
} from '../constants/enums.js';
import { listQuery, objectId, requiredText } from './common.js';

const blankable = (schema) =>
  z.preprocess((value) => (value === '' || value === null ? undefined : value), schema.optional());

const choice = (values) => blankable(z.enum(Object.values(values), 'INVALID'));
const required = (values) => z.enum(Object.values(values), 'REQUIRED');
const revision = z.number('REQUIRED').int().min(0);

const memberFields = {
  fullName: requiredText(100),
  age: z.coerce.number('REQUIRED').int('INVALID').min(0, 'INVALID').max(130, 'INVALID'),
  gender: required(GENDER),
  category: choice(CATEGORY),
  relationship: required(RELATIONSHIP),
  education: required(EDUCATION),
  employmentCategory: required(EMPLOYMENT_CATEGORY),
};

const householdFields = {
  familyHeadName: requiredText(100),
  houseNumber: requiredText(50),
  locality: requiredText(150),
  numberOfPeople: blankable(z.coerce.number().int('INVALID')), // ignored: the total is the number of members
  surveyOfficer: blankable(objectId), // used only when an administrator saves
  members: z
    .array(z.strictObject({ _id: objectId.optional(), ...memberFields }))
    .min(1, 'REQUIRED')
    .max(100),
};

export const householdBody = z.strictObject(householdFields);
export const householdUpdateBody = z.strictObject({ ...householdFields, revision });
export const citizenBody = z.strictObject({ ...memberFields, revision });

export const householdListQuery = listQuery({
  officer: objectId.optional(),
  sort: z.enum(['recent', 'newest', 'oldest', 'name']).optional(),
});
export const citizenListQuery = listQuery({
  officer: objectId.optional(),
  household: objectId.optional(),
  sort: z.enum(['name', 'nameDescending', 'youngest', 'eldest', 'newest']).optional(),
  employmentCategory: z.enum(Object.values(EMPLOYMENT_CATEGORY)).optional(),
  education: z.enum(Object.values(EDUCATION)).optional(),
});
