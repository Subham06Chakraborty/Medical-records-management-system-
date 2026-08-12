/**
 * ============================================================
 * FILE: dashboardService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Aggregates doctor statistics and summary data.
 *
 * WHAT IS IMPLEMENTED:
 * - getDashboardSummary(doctorId)
 *
 * DATA OPERATED ON:
 * - mockStore collections.
 *
 * EXPORTS:
 * - getDashboardSummary — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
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
  labRequests,
  diagnosticRequests,
  notifications,
  consentRecords,
  consultations,
  patients,
  findById,
} = require('../../utils/mockStore');
const { ROLES, APPOINTMENT_STATUS, REQUEST_STATUS, CONSENT_STATUS } = require('../../config/constants');

const getDashboardSummary = (doctorId) => {
  // 1. Today's Appointments
  const todayStr = new Date().toDateString();
  const todaysAppointments = appointments
    .filter(
      (a) =>
        a.doctorId === doctorId &&
        new Date(a.date).toDateString() === todayStr
    )
    .sort((a, b) => a.timeSlot.startTime.localeCompare(b.timeSlot.startTime))
    .map((a) => {
      const pat = findById(patients, a.patientId);
      return {
        ...a,
        patientName: pat ? `${pat.firstName} ${pat.lastName}` : 'Unknown Patient',
      };
    });

  // 2. Upcoming Appointments (Next 3 confirmed)
  const now = new Date();
  const upcomingAppointments = appointments
    .filter(
      (a) =>
        a.doctorId === doctorId &&
        a.status === APPOINTMENT_STATUS.CONFIRMED &&
        new Date(a.date) >= now
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3)
    .map((a) => {
      const pat = findById(patients, a.patientId);
      return {
        ...a,
        patientName: pat ? `${pat.firstName} ${pat.lastName}` : 'Unknown Patient',
      };
    });

  // 3. Stats
  const totalPatients = consentRecords.filter(
    (c) => c.doctorId === doctorId && c.status === CONSENT_STATUS.ACTIVE
  ).length;
  const totalAppointments = appointments.filter((a) => a.doctorId === doctorId).length;
  const totalPrescriptions = prescriptions.filter((p) => p.doctorId === doctorId).length;
  const totalPendingLabRequests = labRequests.filter(
    (r) => r.doctorId === doctorId && r.status === REQUEST_STATUS.PENDING
  ).length;
  const totalPendingDiagnosticRequests = diagnosticRequests.filter(
    (r) => r.doctorId === doctorId && r.status === REQUEST_STATUS.PENDING
  ).length;
  const unreadNotifications = notifications.filter(
    (n) => n.recipientId === doctorId && n.recipientRole === ROLES.DOCTOR && !n.isRead
  ).length;

  const stats = {
    totalPatients,
    totalAppointments,
    totalPrescriptions,
    pendingLabRequests: totalPendingLabRequests,
    pendingDiagnosticRequests: totalPendingDiagnosticRequests,
    unreadNotifications,
  };

  // 4. Recent Consultations (Last 5)
  const recentConsultations = consultations
    .filter((c) => c.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map((c) => {
      const pat = findById(patients, c.patientId);
      return {
        ...c,
        patientName: pat ? `${pat.firstName} ${pat.lastName}` : 'Unknown Patient',
      };
    });

  return {
    todaysAppointments,
    stats,
    recentConsultations,
    upcomingAppointments,
  };
};

module.exports = {
  getDashboardSummary,
};
