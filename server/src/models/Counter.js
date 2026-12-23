import mongoose from 'mongoose';

// Internal: one document per ID sequence. Not a business record.
const counterSchema = new mongoose.Schema(
  { _id: String, value: { type: Number, default: 0 } },
  { versionKey: false },
);

counterSchema.statics.next = async function next(sequence) {
  const counter = await this.findOneAndUpdate(
    { _id: sequence },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return counter.value;
};

export default mongoose.model('Counter', counterSchema);
