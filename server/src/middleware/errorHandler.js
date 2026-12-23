import mongoose from 'mongoose';
import { fieldError } from '../constants/fieldErrors.js';
import ApiError from '../utils/ApiError.js';
import { sendError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

const DUPLICATE_KEY = 11000;

function fromValidationError(error) {
  const details = Object.values(error.errors).map(({ path, name, message }) => ({
    ...fieldError(path, 'INVALID'),
    ...(name !== 'CastError' && { message }),
  }));
  return ApiError.invalidFields(details);
}

function fromDuplicateKey(error) {
  if (error.keyPattern?.uniqueAddressKey) return ApiError.duplicateHousehold();
  const details = Object.keys(error.keyPattern ?? {})
    .filter((field) => field !== 'isDeleted')
    .map((field) => fieldError(field, 'IN_USE'));
  return ApiError.conflict('A record with these details already exists', details);
}

function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (error instanceof mongoose.Error.ValidationError) return fromValidationError(error);
  if (error instanceof mongoose.Error.CastError) {
    return ApiError.badRequest('The request contains an invalid value', [
      fieldError(error.path, 'INVALID'),
    ]);
  }
  if (error instanceof mongoose.Error.VersionError) return ApiError.staleRecord();
  if (error?.code === DUPLICATE_KEY) return fromDuplicateKey(error);
  if (error?.type === 'entity.parse.failed') {
    return ApiError.badRequest('The request body is not valid JSON');
  }
  if (error?.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large');
  }
  // Remaining body-parser and router errors, such as a malformed URL or unsupported charset.
  if (error?.status >= 400 && error.status < 500) {
    return new ApiError(error.status, 'BAD_REQUEST', 'The request could not be processed');
  }
  return null;
}

export function notFoundHandler(_req, _res, next) {
  next(ApiError.notFound('This API route does not exist'));
}

// Express recognises an error handler by its four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const known = toApiError(error);
  if (known) return sendError(res, known);

  logger.error('Unhandled error', { requestId: req.id, name: error?.name, stack: error?.stack });
  return sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong on the server',
  });
}
