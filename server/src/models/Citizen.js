import mongoose from 'mongoose';
import {
  CATEGORY,
  EDUCATION,
  EMPLOYMENT_CATEGORY,
  GENDER,
  MARITAL_STATUS,
  RELATIONSHIP,
  RESIDENTIAL_STATUS,
} from '../constants/enums.js';
import { completedYears, yearsBefore } from '../utils/age.js';
import { TEXT_ORDER } from '../utils/listing.js';
import { personNameKey } from '../utils/matchKeys.js';
import { isNotFutureDate } from '../utils/validators.js';
import cleanJson from './plugins/cleanJson.js';
import publicId from './plugins/publicId.js';
import softDelete from './plugins/softDelete.js';

const { ObjectId } = mongoose.Schema.Types;
const MAX_AGE = 130;

export function ageBasisOf({ dateOfBirth, age, ageRecordedAt }) {
  if (dateOfBirth) return dateOfBirth;
  return Number.isInteger(age) ? yearsBefore(age, ageRecordedAt) : undefined;
}

const citizenSchema = new mongoose.Schema(
  {
    household: { type: ObjectId, ref: 'Household', required: true },
    // Copied from the household, so that searches and statistics need only this collection.
    surveyOfficer: { type: ObjectId, ref: 'User', required: true },
    surveyDate: { type: Date },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    nameKey: { type: String },
    searchTerms: { type: [String], select: false }, // set by services/surveyCommit.js
    // Either a date of birth or an age is needed. With a date of birth, age is worked out from it.
    dateOfBirth: {
      type: Date,
      validate: { validator: isNotFutureDate, message: 'Date of birth cannot be in the future' },
    },
    age: {
      type: Number,
      required: [true, 'Enter a date of birth or an age'],
      min: [0, 'Age cannot be negative'],
      max: [MAX_AGE, `Age cannot be more than ${MAX_AGE}`],
      validate: { validator: Number.isInteger, message: 'Enter age in whole years' },
    },
    // The day `age` was true, so it can be brought up to date later.
    ageRecordedAt: { type: Date },
    // Date of birth, or an estimate from the age given. Ages are filtered and counted by this.
    ageBasis: { type: Date },
    gender: { type: String, enum: Object.values(GENDER), required: true },
    relationship: { type: String, enum: Object.values(RELATIONSHIP), required: true },
    category: { type: String, enum: Object.values(CATEGORY) }, // optional
    maritalStatus: { type: String, enum: Object.values(MARITAL_STATUS) },
    education: { type: String, enum: Object.values(EDUCATION), required: true },
    employmentCategory: {
      type: String,
      enum: Object.values(EMPLOYMENT_CATEGORY),
      required: true,
    },
    occupation: { type: String, trim: true, maxlength: 100 },
    residentialStatus: {
      type: String,
      enum: Object.values(RESIDENTIAL_STATUS),
      default: RESIDENTIAL_STATUS.PERMANENT,
    },
    // True when removed together with the household, and so restored with it.
    deletedWithHousehold: { type: Boolean, default: false },
    createdBy: { type: ObjectId, ref: 'User' },
    updatedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

citizenSchema.plugin(publicId, { field: 'citizenId', prefix: 'CTZ' });
citizenSchema.plugin(softDelete);
citizenSchema.plugin(cleanJson, { hide: ['nameKey', 'searchTerms', 'ageBasis', 'deletedWithHousehold'] });

citizenSchema.index({ household: 1, isDeleted: 1 });
// One family head per household.
citizenSchema.index(
  { household: 1, relationship: 1 },
  {
    unique: true,
    partialFilterExpression: { relationship: RELATIONSHIP.HEAD, isDeleted: false },
  },
);
citizenSchema.index({ fullName: 1, _id: 1 }, { collation: TEXT_ORDER, name: 'fullName_sorted' });
citizenSchema.index({ searchTerms: 1 });
citizenSchema.index({ surveyDate: -1, _id: -1 });
citizenSchema.index({ surveyOfficer: 1, surveyDate: -1 });
citizenSchema.index({ isDeleted: 1, employmentCategory: 1 });
citizenSchema.index({ isDeleted: 1, education: 1 });
citizenSchema.index({ ageBasis: 1, _id: 1 });
citizenSchema.index({ nameKey: 1 });
// The survey service puts the household it is saving on $locals. Otherwise it is looked up.
citizenSchema.pre('validate', async function copyFromHousehold() {
  const { household: known } = this.$locals;
  if (!known && !this.isModified('household')) return;
  const household =
    known ??
    (await mongoose.model('Household').findById(this.household).session(this.$session()));
  if (!household) {
    this.invalidate('household', 'Choose an existing household');
    return;
  }
  this.set({
    surveyOfficer: household.surveyOfficer,
    surveyDate: household.surveyDate,
  });
});

citizenSchema.pre('validate', function setNameKey() {
  if (this.isModified('fullName')) this.nameKey = personNameKey(this.fullName);
});

citizenSchema.pre('validate', function setAge() {
  const changed = this.isModified('dateOfBirth') || this.isModified('age');
  if (!changed) return;
  if (this.dateOfBirth) this.age = completedYears(this.dateOfBirth);
  this.ageRecordedAt = new Date();
  this.ageBasis = ageBasisOf(this);
});

// Age today. An estimate when only an age was given at the survey.
citizenSchema.virtual('currentAge').get(function currentAge() {
  const basis = ageBasisOf(this);
  return basis ? completedYears(basis) : undefined;
});

export default mongoose.model('Citizen', citizenSchema);
