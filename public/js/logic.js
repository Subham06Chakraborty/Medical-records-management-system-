import { signIn, registerPatient, registerDoctor, registerStaff, resetPassword, getAuthErrorMessage, resendVerificationEmail, onAuthChange, getCurrentUserData } from './auth.js';
import { toast } from './toast.js';
import { logger } from './logger.js';
import { validateSchema, Patterns, ValidationError } from './validator.js';
import { authLimiter, RateLimitExceededError } from './rateLimiter.js';

// ── DOM refs ─────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

const errorBanner   = $('auth-error');
const successBanner = $('auth-success');
const authCard      = $('auth-card');
const forgotCard    = $('forgot-card');

// ── Show error / success banner ──────────────────────────
function showError(msg) {
  errorBanner.textContent  = msg;
  errorBanner.classList.add('visible');
  successBanner.classList.remove('visible');
}

function showSuccess(msg) {
  successBanner.textContent = msg;
  successBanner.classList.add('visible');
  errorBanner.classList.remove('visible');
}

function clearMessages() {
  errorBanner.classList.remove('visible');
  successBanner.classList.remove('visible');
}

function setLoading(btn, loading) {
  btn.classList.toggle('loading', loading);
  btn.disabled = loading;
}

// ── Redirect if already signed in ────────────────────────
onAuthChange(async (user) => {
  if (!user) return;
  if (!user.emailVerified) return;
  // Fetch role
  try {
    const data = await getCurrentUserData();
    if (data?.role) {
      window.location.replace(`/${data.role}/index.html`);
    }
  } catch (err) {
    logger.error(err, { context: 'Redirect logic' });
  }
});

// ── TAB SWITCHING ────────────────────────────────────────
const tabLogin    = $('tab-login');
const tabRegister = $('tab-register');
const panelLogin  = $('panel-login');
const panelReg    = $('panel-register');

tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  panelLogin.style.display = 'block';
  panelReg.style.display = 'none';
  clearMessages();
});

tabRegister.addEventListener('click', () => {
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  panelLogin.style.display = 'none';
  panelReg.style.display = 'block';
  clearMessages();
});

// ── LOGIN FORM ───────────────────────────────────────────
const loginForm = $('login-form');
const loginBtn  = $('login-btn');
const resendDiv = $('resend-verify');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessages();
  
  const email    = loginForm.email.value.trim();
  const password = loginForm.password.value;

  if (!email || !password) return showError('Please fill in all fields.');

  setLoading(loginBtn, true);
  try {
    authLimiter.increment(); // Apply exponential backoff rate limiter
    const { role } = await signIn(email, password);
    authLimiter.reset(); // Reset on success

    toast.success('Welcome back!', 'Redirecting to your dashboard…');
    setTimeout(() => {
      window.location.href = `/${role}/index.html`;
    }, 800);
  } catch (err) {
    if (err instanceof RateLimitExceededError) {
      showError(`${err.message} (${Math.ceil(err.retryAfterMs/1000)}s)`);
      logger.warn('Rate limit exceeded on login', { email });
    } else {
      logger.error(err, { context: 'Login Submission', email });
      const msg = getAuthErrorMessage(err);
      showError(msg);
      if (err.code === 'auth/email-not-verified') {
        resendDiv.style.display = 'block';
      }
    }
  } finally {
    setLoading(loginBtn, false);
  }
});

// Resend verification email
$('resend-btn')?.addEventListener('click', async () => {
  try {
    authLimiter.increment();
    await resendVerificationEmail();
    showSuccess('Verification email resent! Please check your inbox.');
  } catch (err) {
    if (err instanceof RateLimitExceededError) {
      showError(`${err.message}`);
    } else {
      logger.error(err, { context: 'Resend Verification' });
      showError('Could not resend email. Please try again.');
    }
  }
});

// ── FORGOT PASSWORD ──────────────────────────────────────
$('forgot-link').addEventListener('click', (e) => {
  e.preventDefault();
  authCard.style.display = 'none';
  forgotCard.style.display = 'block';
  clearMessages();
});

$('back-to-auth-link').addEventListener('click', (e) => {
  e.preventDefault();
  forgotCard.style.display = 'none';
  authCard.style.display = 'block';
  clearMessages();
});

const forgotForm = $('forgot-form');
const forgotBtn  = $('forgot-btn');

forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessages();
  const email = $('forgot-email').value.trim();
  if (!email) return showError('Please enter your email address.');

  setLoading(forgotBtn, true);
  try {
    authLimiter.increment();
    await resetPassword(email);
    showSuccess('Password reset link sent! Check your inbox.');
    forgotForm.reset();
  } catch (err) {
    if (err instanceof RateLimitExceededError) {
      showError(err.message);
    } else {
      logger.error(err, { context: 'Forgot Password', email });
      showError(getAuthErrorMessage(err));
    }
  } finally {
    setLoading(forgotBtn, false);
  }
});

// ── REGISTRATION ─────────────────────────────────────────
let selectedRole = 'patient';

// Role selection
const roleCards = document.querySelectorAll('.role-card');
roleCards.forEach((card) => {
  card.addEventListener('click', () => {
    roleCards.forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedRole = card.dataset.role;

    const doctorFields = $('doctor-fields');
    doctorFields.style.display = selectedRole === 'doctor' ? 'block' : 'none';
  });
});

// Step 1 → Step 2
$('role-next-btn').addEventListener('click', () => {
  $('reg-step-role').style.display = 'none';
  $('reg-step-form').style.display = 'block';
});

// Step 2 → Back to Step 1
$('reg-back-btn').addEventListener('click', () => {
  $('reg-step-form').style.display = 'none';
  $('reg-step-role').style.display = 'block';
  clearMessages();
});

// Register form submission
const registerForm = $('register-form');
const registerBtn  = $('register-btn');

// Schemas for strict validation
const BaseSchema = {
  firstName: { type: 'string', required: true, minLength: 2, maxLength: 50, pattern: Patterns.NAME },
  lastName:  { type: 'string', required: true, minLength: 2, maxLength: 50, pattern: Patterns.NAME },
  email:     { type: 'string', required: true, pattern: Patterns.EMAIL },
  phone:     { type: 'string', required: true, pattern: Patterns.PHONE },
  password:  { type: 'string', required: true, minLength: 8, pattern: Patterns.PASSWORD }
};

const PatientSchema = {
  ...BaseSchema,
  dateOfBirth: { type: 'string', required: true },
  gender:      { type: 'string', required: true },
  city:        { type: 'string', required: true },
  state:       { type: 'string', required: true },
  pincode:     { type: 'string', required: true }
};

const DoctorSchema = {
  ...BaseSchema,
  registrationNumber: { type: 'string', required: true },
  specialization:     { type: 'string', required: true }
};

const StaffSchema = {
  ...BaseSchema
};

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessages();

  const data = {
    firstName:          registerForm.firstName.value.trim(),
    lastName:           registerForm.lastName.value.trim(),
    email:              registerForm.email.value.trim(),
    phone:              registerForm.phone.value.trim(),
    password:           registerForm.password.value,
    confirmPassword:    registerForm.confirmPassword.value,
    dateOfBirth:        registerForm.dateOfBirth.value.trim(),
    gender:             registerForm.gender.value.trim(),
    city:               registerForm.city.value.trim(),
    state:              registerForm.state.value.trim(),
    pincode:            registerForm.pincode.value.trim(),
    registrationNumber: registerForm.registrationNumber?.value.trim(),
    specialization:     registerForm.specialization?.value,
  };

  if (data.password !== data.confirmPassword) {
    return showError('Passwords do not match.');
  }

  // Strict Schema Validation
  try {
    let schema;
    if (selectedRole === 'patient') schema = PatientSchema;
    else if (selectedRole === 'doctor') schema = DoctorSchema;
    else schema = StaffSchema;
    
    validateSchema(data, schema);
  } catch (err) {
    if (err instanceof ValidationError) {
      return showError(err.message);
    }
  }

  setLoading(registerBtn, true);
  try {
    authLimiter.increment();
    
    if (selectedRole === 'patient') {
      await registerPatient(data);
    } else if (selectedRole === 'doctor') {
      await registerDoctor(data);
    } else {
      data.role = selectedRole;
      await registerStaff(data);
    }

    // Show step 3 (verification sent)
    $('verify-email-display').textContent = data.email;
    $('reg-step-form').style.display = 'none';
    $('reg-step-verify').style.display = 'block';
    toast.success('Account created!', 'Please check your email to verify.');
  } catch (err) {
    if (err instanceof RateLimitExceededError) {
      showError(err.message);
    } else {
      logger.error(err, { context: 'Registration', role: selectedRole });
      showError(getAuthErrorMessage(err));
    }
  } finally {
    setLoading(registerBtn, false);
  }
});

// Back to login from verification step
$('back-to-login-btn').addEventListener('click', () => {
  tabLogin.click();
  $('reg-step-verify').style.display = 'none';
  $('reg-step-form').style.display = 'none';
  $('reg-step-role').style.display = 'block';
  registerForm.reset();
});

// ── URL PARAMETER PARSING ──────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const roleParam = urlParams.get('role');
  
  if (roleParam) {
    tabRegister.click();
    const targetCard = document.getElementById(`role-${roleParam}`);
    if (targetCard) {
      targetCard.click();
    }
  }
});
