import mongoose from 'mongoose';

const FILTERED_QUERIES = [
  'find',
  'findOne',
  'findOneAndUpdate',
  'findOneAndReplace',
  'countDocuments',
  'distinct',
  'updateOne',
  'updateMany',
];

// Adds soft-delete fields and hides deleted records from queries and aggregations.
// To include them, pass the option { withDeleted: true } or filter on isDeleted yourself.
export default function softDelete(schema) {
  schema.add({
    isDeleted: { type: Boolean, default: false, required: true },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  });

  schema.pre(FILTERED_QUERIES, { query: true, document: false }, function hideDeleted() {
    if (this.getOptions().withDeleted || 'isDeleted' in this.getFilter()) return;
    this.where({ isDeleted: false });
  });

  schema.pre('aggregate', function hideDeleted() {
    if (this.options.withDeleted) {
      delete this.options.withDeleted;
      return;
    }
    this.pipeline().unshift({ $match: { isDeleted: false } });
  });

  schema.methods.softDelete = function markDeleted(userId, options) {
    this.set({ isDeleted: true, deletedAt: new Date(), deletedBy: userId ?? null });
    // Only these fields change, so an older record that predates a newer rule can still be removed.
    return this.save({ ...options, validateModifiedOnly: true });
  };

  schema.methods.restore = function restore(options) {
    this.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    return this.save(options);
  };
}
