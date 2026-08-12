/**
 * ============================================================
 * FILE: errorHandler.js
 * MODULE: Middleware
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express 4-argument global error handler.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - Error objects passed through next(err).
 *
 * EXPORTS:
 * - errorHandler (Express error middleware function) — [Exported component]
 *
 * DEPENDENCIES:
 * - multer
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const multer = require('multer');

/**
 * Global Express error handler.
 * 4-argument signature is required by Express to identify it as an error handler.
 *
 * @param {Error}                      err
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next  (required in signature)
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[MediVault Error]', err.message || err);

  // ── express-validator validation errors ─────────────────────
  // These arrive as an Error whose .errors property is the validation array
  if (err.type === 'expressValidatorError' || Array.isArray(err.errors)) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed. Please check the request body.',
      errors: err.errors,
    });
  }

  // ── JWT errors ───────────────────────────────────────────────
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token has expired. Please log in again.',
      errors: [],
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token. Authentication failed.',
      errors: [],
    });
  }

  // ── Multer errors ─────────────────────────────────────────────
  if (err instanceof multer.MulterError) {
    let message = 'File upload error.';

    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File is too large. Maximum allowed size is 5 MB.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = err.message || 'Unexpected file field or disallowed file type.';
    }

    return res.status(400).json({
      success: false,
      message,
      errors: [{ code: err.code, field: err.field }],
    });
  }

  // ── Malformed JSON body ───────────────────────────────────────
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body.',
      errors: [{ message: err.message }],
    });
  }

  // ── Generic fallback ─────────────────────────────────────────
  const statusCode = err.statusCode || err.status || 500;
  const message =
    process.env.NODE_ENV === 'development'
      ? err.message || 'An unexpected error occurred.'
      : 'An internal server error occurred. Please try again later.';

  return res.status(statusCode).json({
    success: false,
    message,
    errors: process.env.NODE_ENV === 'development' ? [err.stack] : [],
  });
};

module.exports = errorHandler;
