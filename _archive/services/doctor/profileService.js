/**
 * ============================================================
 * FILE: profileService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor profile & settings.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.doctors.
 * - Modifies doctor.profile
 * - doctor.professional
 * - doctor.availability
 * - 
 * - and doctor.password.
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../utils/tokenHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { doctors, findById, updateInStore } = require('../../utils/mockStore');
const { hashPassword, comparePassword } = require('../../utils/tokenHelper');

/**
 * Helper to fetch doctor and sanitize.
 */
const sanitize = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

/**
 * Get the full doctor profile.
 */
const getProfile = (doctorId) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }
  return sanitize(doctor);
};

/**
 * Update basic personal info.
 * Updates: firstName, lastName, dateOfBirth, gender, phone, bio
 */
const updateProfile = (doctorId, data) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  const updatedProfile = { ...doctor.profile, ...data };
  const updated = updateInStore(doctors, doctorId, {
    profile: updatedProfile,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Update professional info.
 * Updates: specialization, qualification, experience, consultationFee, hospital, clinicAddress
 * (registrationNumber cannot be updated here as it is primary ID)
 */
const updateProfessionalInfo = (doctorId, data) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  const updatedProfessional = { ...doctor.professional };
  if (data.specialization !== undefined) updatedProfessional.specialization = data.specialization;
  if (data.qualification !== undefined) updatedProfessional.qualification = data.qualification;
  if (data.experience !== undefined) updatedProfessional.experience = data.experience;
  if (data.consultationFee !== undefined) updatedProfessional.consultationFee = data.consultationFee;
  if (data.hospital !== undefined) updatedProfessional.hospital = data.hospital;
  if (data.clinicAddress !== undefined) updatedProfessional.clinicAddress = data.clinicAddress;
  if (data.city !== undefined) updatedProfessional.city = data.city;
  if (data.state !== undefined) updatedProfessional.state = data.state;

  const updated = updateInStore(doctors, doctorId, {
    professional: updatedProfessional,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Update profile photo path.
 * Updates: profile.profilePhoto
 */
const updateProfilePhoto = (doctorId, filePath) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  const updatedProfile = { ...doctor.profile, profilePhoto: filePath };
  const updated = updateInStore(doctors, doctorId, {
    profile: updatedProfile,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Update availability schedule.
 * Updates: availability
 */
const updateAvailability = (doctorId, availabilityArray) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  const updated = updateInStore(doctors, doctorId, {
    availability: availabilityArray,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Change doctor password.
 * Updates: password
 */
const changePassword = async (doctorId, currentPassword, newPassword) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor not found.'), { statusCode: 404 });
  }

  const isMatch = await comparePassword(currentPassword, doctor.password);
  if (!isMatch) {
    throw Object.assign(new Error('Current password is incorrect.'), { statusCode: 400 });
  }

  const hashedPassword = await hashPassword(newPassword);
  updateInStore(doctors, doctorId, {
    password: hashedPassword,
    updatedAt: new Date().toISOString()
  });
};

module.exports = {
  getProfile,
  updateProfile,
  updateProfessionalInfo,
  updateProfilePhoto,
  updateAvailability,
  changePassword,
};
