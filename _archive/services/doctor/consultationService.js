/**
 * ============================================================
 * FILE: consultationService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor consultations.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.consultations
 * - mockStore.consentRecords
 * - 
 * - mockStore.appointments
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../config/constants
 * - ../../utils/consentHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  consultations,
  consentRecords,
  appointments,
  patients,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../../utils/mockStore');

const { APPOINTMENT_STATUS } = require('../../config/constants');

const { hasConsentOrAppointment } = require('../../utils/consentHelper');

/**
 * Sanitize patient object (remove password).
 */
const sanitizePatient = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Create a new consultation record.
 */
const createConsultation = (doctorId, data) => {
  const {
    patientId,
    appointmentId,
    chiefComplaint,
    diagnosis,
    clinicalNotes,
    treatmentPlan,
    followUpDate,
    vitalSigns
  } = data;

  if (!patientId) {
    throw Object.assign(new Error('patientId is required.'), { statusCode: 400 });
  }

  // Validate consent
  if (!hasConsentOrAppointment(doctorId, patientId)) {
    throw Object.assign(new Error('Patient has not granted you access to their records.'), { statusCode: 403 });
  }

  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const newConsultation = {
    id: generateId(),
    patientId,
    doctorId,
    appointmentId: appointmentId || null,
    status: 'draft',
    chiefComplaint,
    diagnosis,
    clinicalNotes,
    treatmentPlan,
    followUpDate: followUpDate || null,
    vitalSigns: vitalSigns || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  addToStore(consultations, newConsultation);
  return newConsultation;
};

/**
 * Get all consultations for this doctor.
 */
const getDoctorConsultations = (doctorId) => {
  return consultations
    .filter((c) => c.doctorId === doctorId)
    .map((c) => {
      const patient = sanitizePatient(findById(patients, c.patientId));
      return { ...c, patient };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Get a single consultation details.
 */
const getConsultationDetails = (doctorId, id) => {
  const consultation = findById(consultations, id);
  if (!consultation || consultation.doctorId !== doctorId) {
    throw Object.assign(new Error('Consultation not found.'), { statusCode: 404 });
  }

  const patient = sanitizePatient(findById(patients, consultation.patientId));
  return { ...consultation, patient };
};

/**
 * Update a draft consultation.
 */
const updateConsultation = (doctorId, id, updates) => {
  const consultation = findById(consultations, id);
  if (!consultation || consultation.doctorId !== doctorId) {
    throw Object.assign(new Error('Consultation not found.'), { statusCode: 404 });
  }

  if (consultation.status !== 'draft') {
    throw Object.assign(new Error('Cannot edit a finalized consultation.'), { statusCode: 400 });
  }

  // Only allow updating specific fields
  const allowedUpdates = {};
  ['chiefComplaint', 'diagnosis', 'clinicalNotes', 'treatmentPlan', 'followUpDate', 'vitalSigns'].forEach((key) => {
    if (updates[key] !== undefined) allowedUpdates[key] = updates[key];
  });

  const updated = updateInStore(consultations, id, {
    ...allowedUpdates,
    updatedAt: new Date().toISOString()
  });

  return updated;
};

/**
 * Finalize a consultation (makes it immutable).
 */
const finalizeConsultation = (doctorId, id) => {
  const consultation = findById(consultations, id);
  if (!consultation || consultation.doctorId !== doctorId) {
    throw Object.assign(new Error('Consultation not found.'), { statusCode: 404 });
  }

  if (consultation.status !== 'draft') {
    throw Object.assign(new Error('Consultation is already finalized.'), { statusCode: 400 });
  }

  const updated = updateInStore(consultations, id, {
    status: 'finalized',
    updatedAt: new Date().toISOString()
  });

  return updated;
};

module.exports = {
  createConsultation,
  getDoctorConsultations,
  getConsultationDetails,
  updateConsultation,
  finalizeConsultation
};
