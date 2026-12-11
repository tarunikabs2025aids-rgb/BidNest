const multer = require('multer');
const { ApiError } = require('../utils/apiResponse');

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File too large. Maximum size is 5MB per file.';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded (max 5).';
    } else {
      message = err.message;
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const msgs = Object.values(err.errors).map((e) => e.message);
    message = msgs[0] || 'Database validation error';
    errors = msgs;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${field}.`;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  if (err instanceof ApiError || statusCode < 500 || process.env.NODE_ENV !== 'production') {
    return res.status(statusCode).json({
      success: false,
      message,
      data: null,
      ...(errors ? { errors } : {}),
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Something went wrong on our side.',
    data: null,
  });
}

module.exports = errorHandler;
