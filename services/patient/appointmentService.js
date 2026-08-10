/**
 * ============================================================
 * FILE: appointmentService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient appointments.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.doctors
 * - mockStore.appointments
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
  doctors,
  appointments,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../../utils/mockStore');

const { createNotification } = require('../../utils/notificationHelper');
const {
  ROLES,
  APPOINTMENT_STATUS,
  NOTIFICATION_TYPES,
} = require('../../config/constants');

/**
 * Sanitize doctor object (remove password).
 */
const sanitizeDoctor = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

/**
 * Get all approved doctors.
 */
const getApprovedDoctors = () => {
  return doctors
    .filter((d) => d.isApproved && d.isActive)
    .map(sanitizeDoctor);
};

/**
 * Get a single approved doctor by ID.
 */
const getDoctorDetails = (doctorId) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor || !doctor.isApproved || !doctor.isActive) {
    throw Object.assign(new Error('Doctor not found or not available.'), { statusCode: 404 });
  }
  return sanitizeDoctor(doctor);
};

/**
 * Validate that the requested time slot matches the doctor's schedule.
 */
const validateTimeSlot = (doctor, dateStr, startTime, endTime) => {
  // Check if date is in the future
  const appointmentDate = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0); // start of today
  if (appointmentDate < now) {
    throw Object.assign(new Error('Appointment date must be in the future.'), { statusCode: 400 });
  }

  // Determine day of the week
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = days[appointmentDate.getDay()];

  // Find availability for this day
  const daySchedule = doctor.availability.find((a) => a.day === dayOfWeek);
  if (!daySchedule) {
    throw Object.assign(new Error(`Doctor is not available on ${dayOfWeek}s.`), { statusCode: 400 });
  }

  // Check if the slot fits within the doctor's schedule for that day
  // (In a real app, we'd check for overlapping existing appointments too)
  const isValidSlot = daySchedule.slots.some((slot) => {
    return startTime >= slot.startTime && endTime <= slot.endTime;
  });

  if (!isValidSlot) {
    throw Object.assign(new Error('The requested time slot is outside the doctor’s available hours.'), { statusCode: 400 });
  }
};

/**
 * Book an appointment with a doctor.
 */
const bookAppointment = (patientId, data) => {
  const { doctorId, date, timeSlot, reason, notes } = data;

  const doctor = findById(doctors, doctorId);
  if (!doctor || !doctor.isApproved || !doctor.isActive) {
    throw Object.assign(new Error('Invalid doctor selected.'), { statusCode: 400 });
  }

  validateTimeSlot(doctor, date, timeSlot.startTime, timeSlot.endTime);

  const newAppointment = {
    id: generateId(),
    patientId,
    doctorId,
    date, // ISO date format (YYYY-MM-DD)
    timeSlot,
    reason,
    notes: notes || '',
    status: APPOINTMENT_STATUS.PENDING,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  addToStore(appointments, newAppointment);

  // Notify doctor
  createNotification(
    doctorId,
    ROLES.DOCTOR,
    NOTIFICATION_TYPES.APPOINTMENT_BOOKED,
    'New Appointment Request',
    `You have a new appointment request for ${date} at ${timeSlot.startTime}.`,
    { appointmentId: newAppointment.id }
  );

  // Notify patient
  createNotification(
    patientId,
    ROLES.PATIENT,
    NOTIFICATION_TYPES.APPOINTMENT_BOOKED,
    'Appointment Booked',
    `Your appointment with Dr. ${doctor.profile.lastName} has been successfully requested and is pending confirmation.`,
    { appointmentId: newAppointment.id }
  );

  return newAppointment;
};

/**
 * Get all appointments for a patient.
 */
const getPatientAppointments = (patientId) => {
  return appointments
    .filter((a) => a.patientId === patientId)
    .map((appointment) => {
      const doctor = sanitizeDoctor(findById(doctors, appointment.doctorId));
      return { ...appointment, doctor };
    });
};

/**
 * Get a single appointment details.
 */
const getAppointmentDetails = (patientId, appointmentId) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.patientId !== patientId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  const doctor = sanitizeDoctor(findById(doctors, appointment.doctorId));
  return { ...appointment, doctor };
};

/**
 * Cancel an appointment.
 */
const cancelAppointment = (patientId, appointmentId) => {
  const appointment = findById(appointments, appointmentId);
  if (!appointment || appointment.patientId !== patientId) {
    throw Object.assign(new Error('Appointment not found.'), { statusCode: 404 });
  }

  if (
    appointment.status !== APPOINTMENT_STATUS.PENDING &&
    appointment.status !== APPOINTMENT_STATUS.CONFIRMED
  ) {
    throw Object.assign(new Error(`Cannot cancel appointment with status '${appointment.status}'.`), { statusCode: 400 });
  }

  const updated = updateInStore(appointments, appointmentId, {
    status: APPOINTMENT_STATUS.CANCELLED,
    updatedAt: new Date().toISOString(),
  });

  // Notify doctor
  createNotification(
    appointment.doctorId,
    ROLES.DOCTOR,
    NOTIFICATION_TYPES.APPOINTMENT_REJECTED, // Reusing rejected enum for cancellation semantics
    'Appointment Cancelled',
    `The appointment on ${appointment.date} at ${appointment.timeSlot.startTime} was cancelled by the patient.`,
    { appointmentId: appointment.id }
  );

  return updated;
};

module.exports = {
  getApprovedDoctors,
  getDoctorDetails,
  bookAppointment,
  getPatientAppointments,
  getAppointmentDetails,
  cancelAppointment,
};
