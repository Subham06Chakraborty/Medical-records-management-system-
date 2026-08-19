# MediVault Execution Flow

This document traces how execution travels through the MediVault application. It maps the gaps between files so we can trace where things break.

## 1. Authentication & Boot Flow

When a user opens the application, the execution follows this path:

1. **`public/index.html` (Landing Page)**
   - The user clicks on a role card (e.g., "Doctor" or "Patient").
   - The UI redirects the browser to `public/auth.html?role=doctor`.

2. **`public/auth.html` (Auth UI)**
   - Loads `public/js/logic.js` which parses the URL parameter and pre-selects the correct registration/login tab.

3. **`public/js/logic.js` (Auth Controller)**
   - **Login Path**: Listens for the login form submit. Calls `signIn(email, password)` from `auth.js`.
   - **Register Path**: Listens for the register form submit. Calls `validateSchema()` from `validator.js`, then `registerDoctor()` from `auth.js`.

4. **`public/js/auth.js` (Firebase Auth Wrapper)**
   - Talks directly to Firebase via the `https://www.gstatic.com/firebasejs/...` SDK.
   - Upon successful login, it queries the Firestore `users` collection to find the user's `role`.
   - Returns the role to `logic.js`.

5. **`public/js/logic.js` (Routing Decision)**
   - Receives the role (e.g., `doctor`).
   - Executes `window.location.href = '/doctor/index.html'`.

---

## 2. Dashboard Rendering Flow (e.g., Doctor)

Once the user lands on a specific domain (e.g., `/doctor/index.html`), here is how the page comes alive:

1. **`public/doctor/index.html` (The View)**
   - Loads the HTML skeleton.
   - Imports `public/js/doctor/dashboard.js` as an ES Module at the bottom of the page.

2. **`public/js/doctor/dashboard.js` (The Controller)**
   - **Step A: Security Guard**: Calls `initRouteGuard({ requireAuth: true, requireRole: 'doctor' })` from `router.js`.
   - **Step B: Data Fetching**: If the guard passes, it calls generic database wrappers like `queryCollection('appointments', ...)` from `api.js` to get the doctor's specific data.
   - **Step C: DOM Manipulation**: Uses `document.getElementById()` to inject the fetched data into the HTML skeleton (e.g., updating the Queue Status Chart or the Appointments List).
   - **Step D: UI Polish**: Calls `initAnimations('doctor')` from `animations.js` to apply the glassmorphic hover effects and intersection observers.

---

## 3. Security & Interception Flow

Any time the user performs an action (clicking login, loading data, uploading a file), the following invisible layers intercept the execution:

1. **`public/js/rateLimiter.js` (Spam Prevention)**
   - Before `signIn()` is called, `authLimiter.increment()` runs. If it fires too many times, it throws a `RateLimitExceededError` and halts execution.

2. **`public/js/logger.js` (Error Catching)**
   - If *any* file throws an unhandled error, `logger.js` (attached to `window.onerror`) catches it.
   - It suppresses the browser console output, sends the raw stack trace to the Firestore `server_logs` collection, and triggers a generic `toast.error()` to the UI so the user doesn't see code paths.

3. **`public/js/patient/prescriptions.js` (File Upload validation)**
   - When a patient selects a file to upload, the execution pauses.
   - A `FileReader` reads the first 4 bytes of the binary data (The Magic Number).
   - If the bytes don't exactly match `FFD8FF` (JPEG) or `25504446` (PDF), the script throws an error and stops the upload, preventing malicious scripts from bypassing the extension check.

---

## 4. Domain Dashboard Routing (Health Monitor & Timeline)

To ensure the correct data reaches the correct user persona without overwhelming a single dashboard:

1. **`patient/index.html` (Health Monitor)**
   - Acts as the primary self-service view for Patients.
   - Embeds the SVG Body Map and Vitals charts directly here, ensuring patients see their own data.

2. **`nurse/index.html` (Timeline of Documents)**
   - Acts as the clinical overview for Nurse staff.
   - Replaces the generic nurse dashboard with the advanced Horizontal Timeline view so clinical staff can track patient history chronologically.
