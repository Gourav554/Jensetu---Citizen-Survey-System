import mongoose from 'mongoose';
import { ROLES } from '../../constants/enums.js';

// Rejects a reference to a record that does not exist or has been deleted.
export function referenceExists(schema, { field, model, filter = {}, message }) {
  schema.pre('validate', async function checkReference() {
    if (!this[field] || !this.isModified(field)) return;
    const found = await mongoose
      .model(model)
      .exists({ _id: this[field], ...filter })
      .session(this.$session());
    if (!found) this.invalidate(field, message);
  });
}

export function surveyOfficerExists(schema, { field }) {
  referenceExists(schema, {
    field,
    model: 'User',
    filter: { role: ROLES.USER },
    message: 'Choose an existing survey officer',
  });
}
