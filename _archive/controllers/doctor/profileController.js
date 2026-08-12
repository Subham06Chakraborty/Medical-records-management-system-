/**
 * ============================================================
 * FILE: profileController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor profile routes.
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
 * - updateProfessionalInfo — [Exported component]
 * - updatePhoto — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/profileService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const profileService = require('../../services/doctor/profileService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

/* ---------------------------------------------------------------
 * GET /api/v1/doctor/profile
 * --------------------------------------------------------------- */
const getProfile = (req, res, next) => {
  try {
    const doctor = profileService.getProfile(req.user.id);
    return sendSuccess(res, 'Profile retrieved successfully.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/doctor/profile
 * --------------------------------------------------------------- */
const updateProfile = (req, res, next) => {
  try {
    const data = req.body;
    const doctor = profileService.updateProfile(req.user.id, data);
    return sendSuccess(res, 'Profile updated successfully.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/doctor/profile/professional
 * --------------------------------------------------------------- */
const updateProfessionalInfo = (req, res, next) => {
  try {
    const data = req.body;
    const doctor = profileService.updateProfessionalInfo(req.user.id, data);
    return sendSuccess(res, 'Professional info updated successfully.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/doctor/profile/photo
 * --------------------------------------------------------------- */
const updatePhoto = (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'No photo file provided.', [], 400);
    }
    const filePath = `/uploads/${req.file.filename}`;
    const doctor = profileService.updateProfilePhoto(req.user.id, filePath);
    return sendSuccess(res, 'Profile photo updated successfully.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/doctor/profile/availability
 * --------------------------------------------------------------- */
const updateAvailability = (req, res, next) => {
  try {
    // Expects { availability: [...] }
    const { availability } = req.body;
    const doctor = profileService.updateAvailability(req.user.id, availability);
    return sendSuccess(res, 'Availability updated successfully.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

/* ---------------------------------------------------------------
 * PUT /api/v1/doctor/settings/change-password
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
  updateProfessionalInfo,
  updatePhoto,
  updateAvailability,
  changePassword,
};
