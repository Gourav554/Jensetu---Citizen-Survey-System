import mongoose from 'mongoose';
import { LOGIN_FAILURE, LOGIN_STATUS, SESSION_END } from '../constants/enums.js';
import cleanJson from './plugins/cleanJson.js';

// A security record: kept as it happened, so it has no soft-delete fields.
// A successful entry is also the session: its token stops working once loggedOutAt is set.
const loginHistorySchema = new mongoose.Schema(
  {
    // Empty when a failed attempt used an email with no account.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    status: { type: String, enum: Object.values(LOGIN_STATUS), required: true },
    failureReason: {
      type: String,
      enum: Object.values(LOGIN_FAILURE),
      required: [
        function isFailure() {
          return this.status === LOGIN_STATUS.FAILED;
        },
        'A failed login needs a reason',
      ],
    },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 512 },
    loggedOutAt: { type: Date },
    endReason: { type: String, enum: Object.values(SESSION_END) },
  },
  { timestamps: true },
);

loginHistorySchema.plugin(cleanJson);

loginHistorySchema.index({ user: 1, createdAt: -1 });
loginHistorySchema.index({ email: 1, createdAt: -1 });
loginHistorySchema.index({ createdAt: -1, _id: -1 });

export default mongoose.model('LoginHistory', loginHistorySchema);
