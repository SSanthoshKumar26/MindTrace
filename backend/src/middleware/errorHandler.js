const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');

function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'Route not found.', 'NOT_FOUND'));
}

function errorHandler(error, _req, res, _next) {
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the 16 MB limit.' } });
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' } });
  if (error?.code === 11000) return res.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' } });
  if (error?.name === 'ValidationError') return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.' } });
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  const body = {
    error: {
      code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
      message: error instanceof AppError ? error.message : 'An unexpected error occurred.',
      ...(error instanceof AppError && error.details ? { details: error.details } : {}),
    },
  };
  if (env.NODE_ENV !== 'production' && !(error instanceof AppError)) body.error.debug = error.message;
  return res.status(statusCode).json(body);
}

module.exports = { notFoundHandler, errorHandler };
