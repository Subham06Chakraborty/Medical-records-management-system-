/**
 * ============================================================
 * FILE: profileController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient profile routes.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions that delegate to profileService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.file
 * - req.user
 *
 * EXPORTS:
 * - getProfile — [Exported component]
 * - updateProfile — [Exported component]
 * - updateMedicalInfo — [Exported component]
 * - updatePhoto — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/profileService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const profileService = require('../../services/patient/profileService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

/* ---------------------------------------------------------------
 * GET /api/v1/patient/profile
 * --------------------------------------------------------------- */
const getProfile = (req, res, next) => {
  try {
    const patient = profileService.getProfile(req.user.id);
    return sendSuccess(res, 'Profile retrieved successfully.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/patient/profile
 * --------------------------------------------------------------- */
const updateProfile = (req, res, next) => {
  try {
    const data = req.body;
    const patient = profileService.updateProfile(req.user.id, data);
    return sendSuccess(res, 'Profile updated successfully.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/patient/profile/medical-info
 * --------------------------------------------------------------- */
const updateMedicalInfo = (req, res, next) => {
  try {
    const data = req.body;
    const patient = profileService.updateMedicalInfo(req.user.id, data);
    return sendSuccess(res, 'Medical info updated successfully.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/patient/profile/photo
 * --------------------------------------------------------------- */
const updatePhoto = (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'No photo file provided.', [], 400);
    }
    // Convert absolute path to a relative URL for the frontend
    const filePath = `/uploads/${req.file.filename}`;
    const patient = profileService.updateProfilePhoto(req.user.id, filePath);
    return sendSuccess(res, 'Profile photo updated successfully.', { patient });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * GET /api/v1/patient/settings
 * --------------------------------------------------------------- */
const getSettings = (req, res, next) => {
  try {
    const settings = profileService.getSettings(req.user.id);
    return sendSuccess(res, 'Settings retrieved successfully.', { settings });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/patient/settings/notifications
 * --------------------------------------------------------------- */
const updateNotificationPreferences = (req, res, next) => {
  try {
    const preferences = req.body;
    const updatedPrefs = profileService.updateNotificationPreferences(req.user.id, preferences);
    return sendSuccess(res, 'Notification preferences updated.', { notificationPreferences: updatedPrefs });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/patient/settings/change-password
 * --------------------------------------------------------------- */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await profileService.changePassword(req.user.id, currentPassword, newPassword);
    return sendSuccess(res, 'Password changed successfully.');
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updateMedicalInfo,
  updatePhoto,
  getSettings,
  updateNotificationPreferences,
  changePassword,
};
