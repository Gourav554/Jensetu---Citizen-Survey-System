import Counter from '../Counter.js';

const DIGITS = 6;

// Adds a readable, permanent, unique ID such as HH-000042. Numbers can skip, but never repeat.
export default function publicId(schema, { field, prefix }) {
  schema.add({
    [field]: { type: String, required: true, unique: true, immutable: true },
  });

  schema.pre('validate', async function assignPublicId() {
    if (!this.isNew || this[field]) return;
    const value = await Counter.next(field);
    this[field] = `${prefix}-${String(value).padStart(DIGITS, '0')}`;
  });
}
