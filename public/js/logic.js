import { signIn, registerPatient, registerDoctor, resetPassword, getAuthErrorMessage, resendVerificationEmail, onAuthChange, getCurrentUserData } from './auth.js';
import { toast } from './toast.js';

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
      window.location.replace(data?.role === 'doctor' ? '/doctor/index.html' : '/patient/index.html');
    } catch {}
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
      const { role } = await signIn(email, password);
      toast.success('Welcome back!', 'Redirecting to your dashboard…');
      setTimeout(() => {
        window.location.href = role === 'doctor' ? '/doctor/index.html' : '/patient/index.html';
      }, 800);
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      showError(msg);
      if (err.code === 'auth/email-not-verified') {
        resendDiv.style.display = 'block';
      }
    } finally {
      setLoading(loginBtn, false);
    }
  });

  // Resend verification email
  $('resend-btn')?.addEventListener('click', async () => {
    try {
      await resendVerificationEmail();
      showSuccess('Verification email resent! Please check your inbox.');
    } catch (err) {
      showError('Could not resend email. Please try again.');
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
      await resetPassword(email);
      showSuccess('Password reset link sent! Check your inbox.');
      forgotForm.reset();
    } catch (err) {
      showError(getAuthErrorMessage(err));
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

    if (!data.firstName || !data.lastName || !data.email || !data.phone || !data.password)
      return showError('Please fill in all required fields.');

    if (data.password !== data.confirmPassword)
      return showError('Passwords do not match.');

    if (data.password.length < 8)
      return showError('Password must be at least 8 characters.');

    if (selectedRole === 'doctor' && (!data.registrationNumber || !data.specialization))
      return showError('Please fill in your medical registration details.');

    setLoading(registerBtn, true);
    try {
      if (selectedRole === 'patient') {
        await registerPatient(data);
      } else {
        await registerDoctor(data);
      }

      // Show step 3 (verification sent)
      $('verify-email-display').textContent = data.email;
      $('reg-step-form').style.display = 'none';
      $('reg-step-verify').style.display = 'block';
      toast.success('Account created!', 'Please check your email to verify.');
    } catch (err) {
      showError(getAuthErrorMessage(err));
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