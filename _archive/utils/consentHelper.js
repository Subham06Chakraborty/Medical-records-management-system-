/**
 * ============================================================
 * FILE: consentHelper.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Helper utility for consent checks.
 *
 * WHAT IS IMPLEMENTED:
 * - hasConsentOrAppointment(doctorId, patientId)
 *
 * DATA OPERATED ON:
 * - mockStore.consentRecords
 * - mockStore.appointments.
 *
 * EXPORTS:
 * - hasConsentOrAppointment — [Exported component]
 * - hasActiveConsent — [Exported component]
 *
 * DEPENDENCIES:
 * - ./mockStore
 * - ../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { consentRecords, appointments } = require('./mockStore');
const { APPOINTMENT_STATUS } = require('../config/constants');

/**
 * Checks if a patient has explicitly granted active consent to a doctor.
 */
const hasActiveConsent = (doctorId, patientId) => {
  return consentRecords.some(
    (c) => c.patientId === patientId && c.doctorId === doctorId && c.status === 'active'
  );
};

/**
 * Checks if a doctor has permission to access patient data.
 * Valid if active consent exists OR there is a confirmed/completed appointment.
 */
const hasConsentOrAppointment = (doctorId, patientId) => {
  if (hasActiveConsent(doctorId, patientId)) return true;

  const hasAppointment = appointments.some(
    (a) =>
      a.patientId === patientId &&
      a.doctorId === doctorId &&
      (a.status === APPOINTMENT_STATUS.CONFIRMED || a.status === APPOINTMENT_STATUS.COMPLETED)
  );

  return hasAppointment;
};

module.exports = {
  hasActiveConsent,
  hasConsentOrAppointment
};
