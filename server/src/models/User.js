import mongoose from 'mongoose';
import { ACCOUNT_STATUS, LANGUAGES, ROLES } from '../constants/enums.js';
import { hashPassword, isStrongPassword, PASSWORD_RULE, verifyPassword } from '../utils/password.js';
import { isEmail, isMobileNumber, normalizeMobileNumber } from '../utils/validators.js';
import cleanJson from './plugins/cleanJson.js';
import publicId from './plugins/publicId.js';
import softDelete from './plugins/softDelete.js';

const { ObjectId } = mongoose.Schema.Types;

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    // Unique across deleted accounts too, so a past officer's identity is never reassigned.
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      validate: { validator: isEmail, message: 'Enter a valid email address' },
    },
    phone: {
      type: String,
      set: normalizeMobileNumber,
      validate: { validator: isMobileNumber, message: 'Enter a valid 10-digit mobile number' },
    },
    password: {
      type: String,
      required: true,
      select: false,
      validate: { validator: isStrongPassword, message: PASSWORD_RULE },
    },
    passwordChangedAt: { type: Date },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER, required: true },
    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.PENDING,
      required: true,
    },
    statusReason: { type: String, trim: true, maxlength: 500 },
    statusChangedAt: { type: Date },
    statusChangedBy: { type: ObjectId, ref: 'User' },
    preferredLanguage: { type: String, enum: LANGUAGES, default: 'en' },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.plugin(publicId, { field: 'userId', prefix: 'USR' });
userSchema.plugin(softDelete);
userSchema.plugin(cleanJson, { hide: ['password'] });

userSchema.index({ role: 1, status: 1, createdAt: -1 });

// Runs after validation, so the rule above checks the plain password and only the hash is stored.
userSchema.pre('save', async function storePasswordHash() {
  if (!this.isModified('password')) return;
  this.password = await hashPassword(this.password);
  this.passwordChangedAt = new Date();
});

// insertMany and query updates skip the hook above and would store the password as plain text.
userSchema.pre('insertMany', () => {
  throw new Error('Create users with User.create() so that passwords are hashed');
});
userSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne'],
  { query: true, document: false },
  function blockPasswordUpdate() {
    const update = this.getUpdate() ?? {};
    const setsPassword = [update, update.$set, update.$setOnInsert].some(
      (fields) => fields && 'password' in fields,
    );
    if (Array.isArray(update) || setsPassword) {
      throw new Error('Change passwords with user.save() so that passwords are hashed');
    }
  },
);

// The document must be loaded with .select('+password').
userSchema.methods.checkPassword = function checkPassword(candidate) {
  return verifyPassword(candidate, this.password);
};

// Token times have one-second precision, so both sides are compared in whole seconds.
userSchema.methods.passwordChangedAfter = function passwordChangedAfter(issuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > issuedAtSeconds;
};

export default mongoose.model('User', userSchema);
