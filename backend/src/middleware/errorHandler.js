class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Handle common PostgreSQL constraint errors cleanly
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Duplicate value violates unique constraint.';
    details = err.detail;
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced record does not exist.';
    details = err.detail;
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Database constraint check failed.';
    details = err.detail;
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = `File upload error: ${err.message}`;
  }

  if (statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
  asyncHandler,
};
