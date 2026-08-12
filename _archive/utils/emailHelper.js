/**
 * ============================================================
 * FILE: emailHelper.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Transactional email sending utility.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - Nodemailer transporter config from process.env;
 * - recipient addresses and dynamic content strings.
 *
 * EXPORTS:
 * - sendOTPEmail — [Exported component]
 * - sendWelcomeEmail — [Exported component]
 * - sendAppointmentEmail — [Exported component]
 *
 * DEPENDENCIES:
 * - nodemailer
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const nodemailer = require('nodemailer');

/* ---- Build transporter ---------------------------------------- */

/**
 * Create a Nodemailer transporter from environment variables.
 * Returns null if EMAIL_HOST is not configured so the helpers can
 * fall back to console logging gracefully.
 */
const buildTransporter = () => {
  const host = process.env.EMAIL_HOST || '';
  const user = process.env.EMAIL_USER || '';
  const pass = process.env.EMAIL_PASS || '';

  // Treat missing or obviously placeholder values as "not configured"
  const isPlaceholder = (v) =>
    !v ||
    v.includes('example.com') ||
    v.includes('your_') ||
    v === 'smtp.example.com';

  if (isPlaceholder(host) || isPlaceholder(user) || !pass || isPlaceholder(pass)) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: false,
    auth: { user, pass },
  });
};

/**
 * Send an email via the transporter, or simulate it to console.
 * Never throws — always resolves so callers are not disrupted.
 *
 * @param {object} mailOptions Nodemailer mail options object.
 */
const sendMail = async (mailOptions) => {
  const transporter = buildTransporter();

  if (!transporter) {
    // SMTP not configured — log to console for prototype testing
    console.log('\n[EMAIL SIMULATION] ─────────────────────────────────');
    console.log(`  To      : ${mailOptions.to}`);
    console.log(`  Subject : ${mailOptions.subject}`);
    console.log(`  Body    :\n${mailOptions.text || mailOptions.html}`);
    console.log('[EMAIL SIMULATION] ─────────────────────────────────\n');
    return;
  }

  try {
    await transporter.sendMail({
      from: `"MediVault" <${process.env.EMAIL_USER}>`,
      ...mailOptions,
    });
  } catch (err) {
    // Log but do not propagate — email failure should not crash the request
    console.error('[EMAIL ERROR]', err.message);
  }
};

/* ---- Public helpers ------------------------------------------- */

/**
 * Send a one-time password (OTP) email to the given address.
 *
 * @param {string} toEmail Recipient email address.
 * @param {string} otp     6-digit OTP string.
 */
const sendOTPEmail = async (toEmail, otp) => {
  await sendMail({
    to: toEmail,
    subject: 'MediVault — Your OTP Code',
    text: [
      'Your MediVault one-time password is:',
      '',
      `  ${otp}`,
      '',
      `This OTP is valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`,
      'Do not share this code with anyone.',
      '',
      '— The MediVault Team',
    ].join('\n'),
  });
};

/**
 * Send a welcome email to a newly registered user.
 *
 * @param {string} toEmail Recipient email address.
 * @param {string} name    Full name of the user.
 * @param {string} role    User role ('patient' | 'doctor' | 'admin').
 */
const sendWelcomeEmail = async (toEmail, name, role) => {
  await sendMail({
    to: toEmail,
    subject: 'Welcome to MediVault!',
    text: [
      `Hello ${name},`,
      '',
      `Welcome to MediVault! Your ${role} account has been created successfully.`,
      '',
      'MediVault is your secure, portable digital health record platform.',
      'You can now log in and start managing your health data.',
      '',
      '— The MediVault Team',
    ].join('\n'),
  });
};

/**
 * Send an appointment status update email.
 *
 * @param {string} toEmail            Recipient email address.
 * @param {object} appointmentDetails Appointment information object.
 * @param {string} appointmentDetails.status  New appointment status.
 * @param {string} appointmentDetails.date    Appointment date string.
 * @param {string} appointmentDetails.time    Appointment time string.
 * @param {string} [appointmentDetails.doctorName]  Doctor's full name.
 * @param {string} [appointmentDetails.patientName] Patient's full name.
 */
const sendAppointmentEmail = async (toEmail, appointmentDetails) => {
  const { status, date, time, doctorName, patientName } = appointmentDetails;

  await sendMail({
    to: toEmail,
    subject: `MediVault — Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    text: [
      'Appointment Update',
      '',
      `Status  : ${status.toUpperCase()}`,
      `Date    : ${date}`,
      `Time    : ${time}`,
      doctorName  ? `Doctor  : ${doctorName}`  : '',
      patientName ? `Patient : ${patientName}` : '',
      '',
      'Log in to MediVault to view full details.',
      '',
      '— The MediVault Team',
    ].filter((line) => line !== '').join('\n'),
  });
};

module.exports = {
  sendOTPEmail,
  sendWelcomeEmail,
  sendAppointmentEmail,
};
