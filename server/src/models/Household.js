import mongoose from 'mongoose';
import { OWNERSHIP } from '../constants/enums.js';
import { isMobileNumber, isNotFutureDate, normalizeMobileNumber } from '../utils/validators.js';
import { TEXT_ORDER } from '../utils/listing.js';
import cleanJson from './plugins/cleanJson.js';
import publicId from './plugins/publicId.js';
import { surveyOfficerExists } from './plugins/references.js';
import softDelete from './plugins/softDelete.js';

const { ObjectId } = mongoose.Schema.Types;

const householdSchema = new mongoose.Schema(
  {
    familyHeadName: { type: String, required: true, trim: true, maxlength: 100 },
    houseNumber: { type: String, required: true, trim: true, maxlength: 50 },
    locality: { type: String, required: true, trim: true, maxlength: 150 },
    address: { type: String, trim: true, maxlength: 500 },
    numberOfPeople: {
      type: Number,
      required: true,
      min: [1, 'A household has at least 1 person'],
      max: [100, 'A household can have at most 100 people'],
      validate: { validator: Number.isInteger, message: 'Enter a whole number' },
    },
    ownership: { type: String, enum: Object.values(OWNERSHIP) },
    contactNumber: {
      type: String,
      set: normalizeMobileNumber,
      validate: { validator: isMobileNumber, message: 'Enter a valid 10-digit mobile number' },
    },
    surveyOfficer: { type: ObjectId, ref: 'User', required: true },
    surveyDate: {
      type: Date,
      required: true,
      default: Date.now,
      validate: { validator: isNotFutureDate, message: 'Survey date cannot be in the future' },
    },
    // The first save. Dashboard trends count the survey on this day, and only once.
    completedAt: { type: Date },

    searchTerms: { type: [String], select: false }, // set by services/surveyCommit.js

    // Duplicate detection, maintained by services/duplicateHouseholds.js.
    addressKey: { type: String },
    // Reserved once submitted, so two records for one address cannot both get through.
    uniqueAddressKey: { type: String },
  },
  // Every save checks and raises `revision`, so nobody overwrites changes they have not seen.
  { timestamps: true, versionKey: 'revision', optimisticConcurrency: true },
);

householdSchema.plugin(publicId, { field: 'householdId', prefix: 'HH' });
householdSchema.plugin(softDelete);
householdSchema.plugin(cleanJson, { hide: ['searchTerms', 'addressKey', 'uniqueAddressKey'] });
householdSchema.plugin(surveyOfficerExists, { field: 'surveyOfficer' });

householdSchema.index({ surveyOfficer: 1, surveyDate: -1 });
householdSchema.index({ updatedAt: -1, _id: -1 });
householdSchema.index({ surveyDate: -1, _id: -1 });
householdSchema.index({ familyHeadName: 1, _id: 1 }, { collation: TEXT_ORDER, name: 'familyHeadName_sorted' });
householdSchema.index({ searchTerms: 1 });
householdSchema.index({ completedAt: 1, isDeleted: 1, surveyOfficer: 1 });
householdSchema.index({ surveyOfficer: 1, completedAt: 1 });
householdSchema.index({ addressKey: 1 });
householdSchema.index(
  { uniqueAddressKey: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false, uniqueAddressKey: { $type: 'string' } },
  },
);

householdSchema.virtual('citizens', {
  ref: 'Citizen',
  localField: '_id',
  foreignField: 'household',
});

export default mongoose.model('Household', householdSchema);
