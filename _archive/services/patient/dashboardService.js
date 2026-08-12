/**
 * ============================================================
 * FILE: dashboardService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Aggregates patient statistics and summary data.
 *
 * WHAT IS IMPLEMENTED:
 * - getDashboardSummary(patientId)
 *
 * DATA OPERATED ON:
 * - mockStore collections.
 *
 * EXPORTS:
 * - getDashboardSummary — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ./healthRecordService
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  appointments,
  prescriptions,
  labReports,
  diagnosticReports,
  labRequests,
  diagnosticRequests,
  notifications,
  consentRecords,
  doctors,
  findById,
} = require('../../utils/mockStore');
const { getHealthRecords } = require('./healthRecordService');
const { ROLES, APPOINTMENT_STATUS, REQUEST_STATUS, CONSENT_STATUS } = require('../../config/constants');

const getDashboardSummary = (patientId) => {
  // 1. Upcoming Appointments (Next 3 confirmed)
  const now = new Date();
  const upcomingAppointments = appointments
    .filter(
      (a) =>
        a.patientId === patientId &&
        a.status === APPOINTMENT_STATUS.CONFIRMED &&
        new Date(a.date) >= now
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3)
    .map((a) => {
      const doc = findById(doctors, a.doctorId);
      return {
        ...a,
        doctorName: doc ? `Dr. ${doc.profile.firstName} ${doc.profile.lastName}` : 'Unknown Doctor',
      };
    });

  // 2. Stats
  const totalAppointments = appointments.filter((a) => a.patientId === patientId).length;
  const totalPrescriptions = prescriptions.filter((p) => p.patientId === patientId).length;
  const totalLabReports = labReports.filter((r) => r.patientId === patientId).length;
  const totalDiagnosticReports = diagnosticReports.filter((r) => r.patientId === patientId).length;
  const unreadNotifications = notifications.filter(
    (n) => n.recipientId === patientId && n.recipientRole === ROLES.PATIENT && !n.isRead
  ).length;
  const activeDoctors = consentRecords.filter(
    (c) => c.patientId === patientId && c.status === CONSENT_STATUS.ACTIVE
  ).length;

  const stats = {
    totalAppointments,
    totalPrescriptions,
    totalLabReports,
    totalDiagnosticReports,
    unreadNotifications,
    activeDoctors,
  };

  // 3. Recent Health Activity (Last 5 items)
  const recentHealthActivity = getHealthRecords(patientId).slice(0, 5);

  // 4. Pending Requests
  const pendingLabRequests = labRequests.filter(
    (r) => r.patientId === patientId && r.status === REQUEST_STATUS.PENDING
  ).length;
  const pendingDiagnosticRequests = diagnosticRequests.filter(
    (r) => r.patientId === patientId && r.status === REQUEST_STATUS.PENDING
  ).length;

  return {
    upcomingAppointments,
    stats,
    recentHealthActivity,
    pendingLabRequests,
    pendingDiagnosticRequests,
  };
};

module.exports = {
  getDashboardSummary,
};
