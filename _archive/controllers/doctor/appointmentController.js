/**
 * ============================================================
 * FILE: appointmentController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor appointments.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to appointmentService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getAppointments — [Exported component]
 * - getAppointment — [Exported component]
 * - acceptAppointment — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/appointmentService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const appointmentService = require('../../services/doctor/appointmentService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getAppointments = (req, res, next) => {
  try {
    const appointmentsList = appointmentService.getDoctorAppointments(req.user.id);
    return sendSuccess(res, 'Appointments retrieved successfully.', { appointments: appointmentsList });
  } catch (err) {
    return next(err);
  }
};

const getAppointment = (req, res, next) => {
  try {
    const appointment = appointmentService.getAppointmentDetails(req.user.id, req.params.appointmentId);
    return sendSuccess(res, 'Appointment details retrieved.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const acceptAppointment = (req, res, next) => {
  try {
    const appointment = appointmentService.acceptAppointment(req.user.id, req.params.appointmentId);
    return sendSuccess(res, 'Appointment accepted successfully.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const rejectAppointment = (req, res, next) => {
  try {
    const { reason } = req.body;
    const appointment = appointmentService.rejectAppointment(req.user.id, req.params.appointmentId, reason);
    return sendSuccess(res, 'Appointment rejected successfully.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const completeAppointment = (req, res, next) => {
  try {
    const appointment = appointmentService.completeAppointment(req.user.id, req.params.appointmentId);
    return sendSuccess(res, 'Appointment completed successfully.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const rescheduleAppointment = (req, res, next) => {
  try {
    const { date, timeSlot } = req.body;
    const appointment = appointmentService.rescheduleAppointment(req.user.id, req.params.appointmentId, date, timeSlot);
    return sendSuccess(res, 'Appointment rescheduled successfully.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  getAppointments,
  getAppointment,
  acceptAppointment,
  rejectAppointment,
  completeAppointment,
  rescheduleAppointment,
};
