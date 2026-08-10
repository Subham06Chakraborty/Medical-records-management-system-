/**
 * ============================================================
 * FILE: consentService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient consent.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.consentRecords
 * - mockStore.doctors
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
  consentRecords,
  doctors,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../../utils/mockStore');

const { createNotification } = require('../../utils/notificationHelper');
const { ROLES } = require('../../config/constants');

const sanitizeDoctor = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

const grantConsent = (patientId, data) => {
  const { doctorId, accessScope, expiresAt } = data;

  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  // Check if active consent already exists
  const existing = consentRecords.find(
    (c) => c.patientId === patientId && c.doctorId === doctorId && c.status === 'active'
  );

  if (existing) {
    throw Object.assign(new Error('Active consent already exists for this doctor.'), { statusCode: 400 });
  }

  const newConsent = {
    id: generateId(),
    patientId,
    doctorId,
    status: 'active',
    grantedAt: new Date().toISOString(),
    revokedAt: null,
    expiresAt: expiresAt || null,
    accessScope: accessScope || ['consultations', 'prescriptions', 'labReports', 'diagnosticReports']
  };

  addToStore(consentRecords, newConsent);

  // Notify doctor
  createNotification(
    doctorId,
    ROLES.DOCTOR,
    'CONSENT_GRANTED',
    'Patient Consent Granted',
    `A patient has granted you access to their health records.`,
    { consentId: newConsent.id, patientId }
  );

  return newConsent;
};

const revokeConsent = (patientId, data) => {
  const { doctorId } = data;

  const existing = consentRecords.find(
    (c) => c.patientId === patientId && c.doctorId === doctorId && c.status === 'active'
  );

  if (!existing) {
    throw Object.assign(new Error('No active consent found for this doctor.'), { statusCode: 404 });
  }

  const updated = updateInStore(consentRecords, existing.id, {
    status: 'revoked',
    revokedAt: new Date().toISOString()
  });

  // Notify doctor
  createNotification(
    doctorId,
    ROLES.DOCTOR,
    'CONSENT_REVOKED',
    'Patient Consent Revoked',
    `A patient has revoked your access to their health records.`,
    { consentId: updated.id, patientId }
  );

  return updated;
};

const getPatientConsents = (patientId) => {
  return consentRecords
    .filter((c) => c.patientId === patientId)
    .map((c) => {
      const doctor = sanitizeDoctor(findById(doctors, c.doctorId));
      return { ...c, doctor };
    })
    .sort((a, b) => new Date(b.grantedAt) - new Date(a.grantedAt));
};

const getConsentDetails = (patientId, id) => {
  const consent = findById(consentRecords, id);
  if (!consent || consent.patientId !== patientId) {
    throw Object.assign(new Error('Consent record not found.'), { statusCode: 404 });
  }

  const doctor = sanitizeDoctor(findById(doctors, consent.doctorId));
  return { ...consent, doctor };
};

module.exports = {
  grantConsent,
  revokeConsent,
  getPatientConsents,
  getConsentDetails
};
