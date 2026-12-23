const BLOCKED_ACCOUNT = {
  PENDING: 'Your registration is waiting for administrator approval',
  REJECTED: 'Your registration was not approved. Contact your administrator',
  INACTIVE: 'Your account has been deactivated. Contact your administrator',
};

// An error whose message is safe to send to the client.
// Every code needs a translation under "errors" in the client's locale files; a test checks this.
export default class ApiError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'The request is not valid', details) {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }

  static invalidFields(details) {
    return new ApiError(400, 'VALIDATION_ERROR', 'Some fields need correction', details);
  }

  static unauthorized(message = 'Sign in to continue') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have permission to do this') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  // 403 when refusing a sign-in, 401 when ending a session that was already open.
  static accountBlocked(status, statusCode = 403) {
    return new ApiError(statusCode, `ACCOUNT_${status}`, BLOCKED_ACCOUNT[status]);
  }

  static notFound(message = 'The requested item was not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'This conflicts with an existing record', details) {
    return new ApiError(409, 'CONFLICT', message, details);
  }

  static duplicateHousehold(matches) {
    return new ApiError(
      409,
      'DUPLICATE_HOUSEHOLD',
      'Another household is already recorded at this address',
      matches,
    );
  }

  static staleRecord() {
    return new ApiError(409, 'STALE_RECORD', 'Someone else changed this record. Reload it first');
  }
}
