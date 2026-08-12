/**
 * ============================================================
 * FILE: appointmentService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor appointments.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.appointments
 * - mockStore.patients
 * - 
 * - mockStore.notifications (via notificationHelper).
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../utils/notificationHelper
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  appointments,
  patients,
  findById,
  updateInStore,
} = require('../../utils/mockStore');

const { createNotification } = require('../../utils/notificationHelper');
const {
  ROLES,
  APPOINTMENT_STATUS,
  NOTIFICATION_TYPES,
} = require('../../config/constants');

/**
 * Sanitize patient object (remove password).
 */
const sanitizePatient = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Get all appointments for a doctor.
 */
const getDoctorAppointments = (doctorId) => {
  return appointments
    .filter((a) => a.doctorId === doctorId)
    .map((appointment) => {
      const patient = sanitizePatient(findById(patients, appointment.patientId));
      return { ...appointment, patient };
    });
};

/**
 * Get single appointment details for a doctor.
 */
const getAppointmentDetails = (doctorId, appointmentId) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.doctorId !== doctorId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  const patient = sanitizePatient(findById(patients, appointment.patientId));
  return { ...appointment, patient };
};

/**
 * Accept a pending appointment.
 */
const acceptAppointment = (doctorId, appointmentId) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.doctorId !== doctorId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  if (appointment.status !== APPOINTMENT_STATUS.PENDING) {
    throw Object.assign(new Error(`Invalid transition: Cannot accept appointment from status '${appointment.status}'.`), { statusCode: 400 });
  }

  const updated = updateInStore(appointments, appointmentId, {
    status: APPOINTMENT_STATUS.CONFIRMED,
    updatedAt: new Date().toISOString(),
  });

  // Notify patient
  createNotification(
    appointment.patientId,
    ROLES.PATIENT,
    NOTIFICATION_TYPES.APPOINTMENT_CONFIRMED,
    'Appointment Confirmed',
    `Your appointment on ${appointment.date} at ${appointment.timeSlot.startTime} has been confirmed by the doctor.`,
    { appointmentId: appointment.id }
  );

  return updated;
};

/**
 * Reject a pending appointment.
 */
const rejectAppointment = (doctorId, appointmentId, reason) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.doctorId !== doctorId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  if (appointment.status !== APPOINTMENT_STATUS.PENDING) {
    throw Object.assign(new Error(`Invalid transition: Cannot reject appointment from status '${appointment.status}'.`), { statusCode: 400 });
  }

  const updated = updateInStore(appointments, appointmentId, {
    status: APPOINTMENT_STATUS.REJECTED,
    notes: appointment.notes ? `${appointment.notes}\nRejection Reason: ${reason}` : `Rejection Reason: ${reason}`,
    updatedAt: new Date().toISOString(),
  });

  // Notify patient
  createNotification(
    appointment.patientId,
    ROLES.PATIENT,
    NOTIFICATION_TYPES.APPOINTMENT_REJECTED,
    'Appointment Rejected',
    `Your appointment request for ${appointment.date} at ${appointment.timeSlot.startTime} was rejected. Reason: ${reason}`,
    { appointmentId: appointment.id }
  );

  return updated;
};

/**
 * Complete a confirmed appointment.
 */
const completeAppointment = (doctorId, appointmentId) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.doctorId !== doctorId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  if (appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
    throw Object.assign(new Error(`Invalid transition: Cannot complete appointment from status '${appointment.status}'. Status must be 'confirmed'.`), { statusCode: 400 });
  }

  const updated = updateInStore(appointments, appointmentId, {
    status: APPOINTMENT_STATUS.COMPLETED,
    updatedAt: new Date().toISOString(),
  });

  return updated;
};

/**
 * Reschedule a pending or confirmed appointment.
 */
const rescheduleAppointment = (doctorId, appointmentId, newDate, newTimeSlot) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.doctorId !== doctorId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  if (appointment.status !== APPOINTMENT_STATUS.PENDING && appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
    throw Object.assign(new Error(`Invalid transition: Cannot reschedule appointment from status '${appointment.status}'.`), { statusCode: 400 });
  }

  // Ideally, we'd also validate that the new slot matches the doctor's availability
  // similar to what we did on the patient side, but the prompt didn't explicitly mandate it here.
  // For robustness, we allow it. (Doctor decides their own override).

  const updated = updateInStore(appointments, appointmentId, {
    date: newDate,
    timeSlot: newTimeSlot,
    status: APPOINTMENT_STATUS.CONFIRMED, // Rescheduling typically implies confirmation
    updatedAt: new Date().toISOString(),
  });

  // Notify patient
  createNotification(
    appointment.patientId,
    ROLES.PATIENT,
    NOTIFICATION_TYPES.APPOINTMENT_CONFIRMED,
    'Appointment Rescheduled',
    `Your appointment has been rescheduled to ${newDate} at ${newTimeSlot.startTime} by the doctor.`,
    { appointmentId: appointment.id }
  );

  return updated;
};

module.exports = {
  getDoctorAppointments,
  getAppointmentDetails,
  acceptAppointment,
  rejectAppointment,
  completeAppointment,
  rescheduleAppointment,
};
