/**
 * ============================================================
 * FILE: authController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient auth routes.
 *
 * WHAT IS IMPLEMENTED:
 * - One controller function per route endpoint, each:
 * - 1. Extracts data from req.body / req.user / req.token
 * - 2. Delegates to the corresponding authService function
 * - 3. Sends a standardised response via responseHelper
 * - 4. Passes unexpected errors to next(err) for the global error handler
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.user (set by authMiddleware)
 * - 
 * - req.token (raw JWT
 * - set by authMiddleware).
 *
 * EXPORTS:
 * - register — [Exported component]
 * - verifyOTP — [Exported component]
 * - login — [Exported component]
 * - logout — [Exported component]
 * - forgotPassword — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/authService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const {
  registerPatient,
  verifyPatientOTP,
  loginPatient,
  logoutPatient,
  forgotPassword,
  resetPassword,
  getPatientProfile,
} = require('../../services/patient/authService');

const {
  sendSuccess,
  sendError,
} = require('../../utils/responseHelper');

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/register
 * --------------------------------------------------------------- */
const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;
    const patient = await registerPatient({ email, password, firstName, lastName, phone });
    return sendSuccess(
      res,
      'Registration successful. Please check your email for the OTP to verify your account.',
      { patient },
      201
    );
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/verify-otp
 * --------------------------------------------------------------- */
const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const patient = await verifyPatientOTP(email, otp);
    return sendSuccess(res, 'Email verified successfully. You can now log in.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/login
 * --------------------------------------------------------------- */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { token, patient }  = await loginPatient(email, password);
    return sendSuccess(res, 'Login successful.', { token, patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/logout
 * Requires: authenticate middleware (sets req.token)
 * --------------------------------------------------------------- */
const logout = (req, res, next) => {
  try {
    logoutPatient(req.token);
    return sendSuccess(res, 'Logged out successfully. Token has been invalidated.');
  } catch (err) {
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/forgot-password
 * --------------------------------------------------------------- */
const forgotPasswordHandler = async (req, res, next) => {
  try {
    const { email } = req.body;
    await forgotPassword(email);
    // Always send success to prevent email enumeration
    return sendSuccess(
      res,
      'If an account exists with this email, a password reset OTP has been sent.'
    );
  } catch (err) {
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * POST /api/v1/patient/auth/reset-password
 * --------------------------------------------------------------- */
const resetPasswordHandler = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    await resetPassword(email, otp, newPassword);
    return sendSuccess(res, 'Password reset successfully. You can now log in with your new password.');
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * GET /api/v1/patient/auth/me
 * Requires: authenticate + authorizeRoles('patient')
 * --------------------------------------------------------------- */
const getMe = (req, res, next) => {
  try {
    const patient = getPatientProfile(req.user.id);
    return sendSuccess(res, 'Profile retrieved successfully.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  register,
  verifyOTP,
  login,
  logout,
  forgotPasswordHandler,
  resetPasswordHandler,
  getMe,
};
