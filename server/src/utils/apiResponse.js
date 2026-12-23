export function sendSuccess(res, data, { statusCode = 200, meta } = {}) {
  return res.status(statusCode).json({ success: true, data, ...(meta && { meta }) });
}

export function sendError(res, { statusCode, code, message, details }) {
  return res.status(statusCode).json({
    success: false,
    error: { code, message, ...(details && { details }), requestId: res.req.id },
  });
}
