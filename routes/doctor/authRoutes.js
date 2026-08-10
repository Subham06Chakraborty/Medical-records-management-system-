/**
 * ============================================================
 * FILE: authRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor authentication endpoints.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /register        — Register with email, password, name, phone, registrationNumber, specialization
 * - POST   /verify-otp      — Confirm email address with 6-digit OTP
 * - POST   /login           — Authenticate and receive JWT
 * - POST   /logout          — Invalidate current JWT (auth required)
 * - POST   /forgot-password — Request a password-reset OTP
 * - POST   /reset-password  — Set new password after OTP verification
 * - GET    /me              — Return own profile (auth + doctor role required)
 *
 * DATA OPERATED ON:
 * - req.body fields; JWT in Authorization header.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/doctor/auth in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/doctor/authController
 * - ../../middlewares/authMiddleware
 * - ../../utils/responseHelper
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router }                  = require('express');
const { body, validationResult }  = require('express-validator');

const {
  register,
  verifyOTP,
  login,
  logout,
  forgotPasswordHandler,
  resetPasswordHandler,
  getMe,
} = require('../../controllers/doctor/authController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { sendError }                    = require('../../utils/responseHelper');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  VALIDATION MIDDLEWARE FACTORY
 * ============================================================ */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field:   e.path || e.param,
      message: e.msg,
    }));
    return sendError(res, 'Validation failed. Please check the request body.', errors, 422);
  }
  return next();
};

/* ============================================================
 *  REUSABLE VALIDATION CHAINS
 * ============================================================ */

/** Valid email, lowercased */
const emailRule = body('email')
  .trim()
  .notEmpty().withMessage('Email is required.')
  .isEmail().withMessage('Must be a valid email address.')
  .normalizeEmail();

/** Password: min 8 chars, at least one digit */
const passwordRule = body('password')
  .notEmpty().withMessage('Password is required.')
  .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
  .matches(/\d/).withMessage('Password must contain at least one number.');

/** New password: same strength rules */
const newPasswordRule = body('newPassword')
  .notEmpty().withMessage('New password is required.')
  .isLength({ min: 8 }).withMessage('New password must be at least 8 characters.')
  .matches(/\d/).withMessage('New password must contain at least one number.');

/** firstName / lastName: 2-50 chars, letters and spaces only */
const nameRule = (field, label) =>
  body(field)
    .trim()
    .notEmpty().withMessage(`${label} is required.`)
    .isLength({ min: 2, max: 50 }).withMessage(`${label} must be 2–50 characters.`)
    .matches(/^[a-zA-Z ]+$/).withMessage(`${label} may only contain letters and spaces.`);

/** Indian 10-digit mobile number */
const phoneRule = body('phone')
  .trim()
  .notEmpty().withMessage('Phone number is required.')
  .matches(/^[6-9]\d{9}$/).withMessage('Must be a valid 10-digit Indian mobile number.');

/** OTP: exactly 6 numeric digits */
const otpRule = body('otp')
  .trim()
  .notEmpty().withMessage('OTP is required.')
  .matches(/^\d{6}$/).withMessage('OTP must be exactly 6 numeric digits.');

/** registrationNumber: min 5 chars, alphanumeric */
const registrationNumberRule = body('registrationNumber')
  .trim()
  .notEmpty().withMessage('Registration number is required.')
  .isLength({ min: 5 }).withMessage('Registration number must be at least 5 characters long.')
  .isAlphanumeric().withMessage('Registration number must be alphanumeric.');

/** specialization: required string */
const specializationRule = body('specialization')
  .trim()
  .notEmpty().withMessage('Specialization is required.')
  .isString().withMessage('Specialization must be a string.');

/* ============================================================
 *  ROUTES
 * ============================================================ */

/**
 * POST /api/v1/doctor/auth/register
 * Public. Registers a new doctor and triggers OTP email.
 */
router.post(
  '/register',
  [
    emailRule,
    passwordRule,
    nameRule('firstName', 'First name'),
    nameRule('lastName', 'Last name'),
    phoneRule,
    registrationNumberRule,
    specializationRule
  ],
  validate,
  register
);

/**
 * POST /api/v1/doctor/auth/verify-otp
 * Public. Verifies email with the OTP received after registration.
 */
router.post(
  '/verify-otp',
  [emailRule, otpRule],
  validate,
  verifyOTP
);

/**
 * POST /api/v1/doctor/auth/login
 * Public. Returns a JWT on valid credentials (if approved).
 */
router.post(
  '/login',
  [emailRule, passwordRule],
  validate,
  login
);

/**
 * POST /api/v1/doctor/auth/logout
 * Protected. Adds current token to blacklist.
 */
router.post('/logout', authenticate, logout);

/**
 * POST /api/v1/doctor/auth/forgot-password
 * Public. Sends a password-reset OTP.
 */
router.post(
  '/forgot-password',
  [emailRule],
  validate,
  forgotPasswordHandler
);

/**
 * POST /api/v1/doctor/auth/reset-password
 * Public. Verifies OTP and sets new password.
 */
router.post(
  '/reset-password',
  [emailRule, otpRule, newPasswordRule],
  validate,
  resetPasswordHandler
);

/**
 * GET /api/v1/doctor/auth/me
 * Protected — doctor role required.
 * Returns the authenticated doctor's profile.
 */
router.get(
  '/me',
  authenticate,
  authorizeRoles(ROLES.DOCTOR),
  getMe
);

module.exports = router;
