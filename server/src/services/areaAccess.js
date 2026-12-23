import { ROLES } from '../constants/enums.js';

// Limits a query to the records a person may see: everything for an administrator, and only the
// records they recorded themselves for a survey officer. Combine with $and so that request
// filters can only narrow the result: Model.find({ $and: [scope, filter] })
export function areaScope(user) {
  if (user.role === ROLES.ADMINISTRATOR) return {};
  return { surveyOfficer: user._id };
}
