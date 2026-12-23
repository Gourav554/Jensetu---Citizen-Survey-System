import { FIELD_ERRORS, fieldError } from '../constants/fieldErrors.js';
import ApiError from '../utils/ApiError.js';

function toDetails(issues) {
  return issues.flatMap((issue) => {
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => fieldError(key, 'UNKNOWN_FIELD'));
    }
    const code = issue.message in FIELD_ERRORS ? issue.message : 'INVALID';
    return [fieldError(issue.path.join('.'), code)];
  });
}

// Checks parts of the request and puts the cleaned values on req.valid. Handlers read only from there.
export default function validate(schemas) {
  return (req, _res, next) => {
    req.valid ??= {};
    const details = [];
    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) req.valid[part] = result.data;
      else details.push(...toDetails(result.error.issues));
    }
    if (details.length > 0) {
      throw ApiError.invalidFields(details);
    }
    next();
  };
}
