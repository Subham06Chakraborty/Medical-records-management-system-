/**
 * ============================================================
 * FILE: healthRecordController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient health records.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to healthRecordService.
 *
 * DATA OPERATED ON:
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getHealthRecords — [Exported component]
 * - getHealthRecord — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/healthRecordService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const healthRecordService = require('../../services/patient/healthRecordService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getHealthRecords = (req, res, next) => {
  try {
    const healthRecords = healthRecordService.getHealthRecords(req.user.id);
    return sendSuccess(res, 'Health records retrieved.', { healthRecords });
  } catch (err) {
    return next(err);
  }
};

const getHealthRecord = (req, res, next) => {
  try {
    const healthRecord = healthRecordService.getHealthRecordDetails(req.user.id, req.params.id);
    return sendSuccess(res, 'Health record details retrieved.', { healthRecord });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  getHealthRecords,
  getHealthRecord,
};
