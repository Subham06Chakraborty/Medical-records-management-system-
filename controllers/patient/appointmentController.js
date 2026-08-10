/**
 * ============================================================
 * FILE: appointmentController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient appointments.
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
 * - getDoctors — [Exported component]
 * - getDoctor — [Exported component]
 * - bookAppointment — [Exported component]
 * - getAppointments — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/appointmentService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const appointmentService = require('../../services/patient/appointmentService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getDoctors = (req, res, next) => {
  try {
    const doctorsList = appointmentService.getApprovedDoctors();
    return sendSuccess(res, 'Approved doctors retrieved successfully.', { doctors: doctorsList });
  } catch (err) {
    return next(err);
  }
};

const getDoctor = (req, res, next) => {
  try {
    const doctor = appointmentService.getDoctorDetails(req.params.doctorId);
    return sendSuccess(res, 'Doctor details retrieved.', { doctor });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const bookAppointment = (req, res, next) => {
  try {
    const data = req.body;
    const appointment = appointmentService.bookAppointment(req.user.id, data);
    return sendSuccess(res, 'Appointment booked successfully.', { appointment }, 201);
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const getAppointments = (req, res, next) => {
  try {
    const appointmentsList = appointmentService.getPatientAppointments(req.user.id);
    return sendSuccess(res, 'Appointments retrieved.', { appointments: appointmentsList });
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

const cancelAppointment = (req, res, next) => {
  try {
    const appointment = appointmentService.cancelAppointment(req.user.id, req.params.appointmentId);
    return sendSuccess(res, 'Appointment cancelled successfully.', { appointment });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  getDoctors,
  getDoctor,
  bookAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
};
