# MediVault Project Architecture & File Guide

Welcome to the MediVault project! This document explains the structure of the application, what each file does, how they connect, and what impact they have on the system. This guide is designed to help you learn and navigate the codebase alongside the project's development.

> [!NOTE]
> **Project Overview:** MediVault is a client-side web application (Vanilla HTML/CSS/JS) powered by Firebase. It uses Firebase Authentication for user login and Firestore as a NoSQL database to store medical records, appointments, and profiles.

---

## 📁 Root Directory
The root directory handles the configuration for Firebase and Node.js (used for tooling or deployment).

*   `firebase.json`: Configures Firebase Hosting (tells Firebase that the `public` folder contains the website).
*   `firestore.rules`: Security rules for the database. **Impact:** Dictates who can read/write data. For example, ensuring patients can only see their own records, while doctors can see their assigned patients.
*   `package.json` / `package-lock.json`: Contains project dependencies.
*   `--FLOW.MD` / `--DECISIONS.MD`: Documentation files we created to track logic and architectural choices.

---

## 📁 `public/` (The Web App)
Everything inside `public` is what gets served to the user's browser. 

*   `index.html`: The main landing or login page. **Impact:** This is the first thing users see. It handles routing users to either the doctor or patient dashboard after login.
*   `404.html`: The error page shown if a user navigates to a URL that doesn't exist.

### 📂 `public/doctor/` & `public/patient/`
These folders contain the actual HTML pages (the views) for each role.
*   **Doctor Pages:** `dashboard.html`, `patients.html`, `appointments.html`, etc.
*   **Patient Pages:** `dashboard.html`, `profile.html`, `prescriptions.html`, etc.
*   **How it works:** When a doctor wants to see their patients, their browser loads `public/doctor/patients.html`.

---

## 📁 `public/js/` (Core Application Logic)
This is the brain of the application. It contains shared JavaScript files that are used across multiple pages to prevent writing the same code twice.

### Core Modules
*   **`firebase.js`**: Initializes the connection to your specific Firebase project using API keys. **Impact:** Without this, the app cannot talk to the database or authenticate users.
*   **`auth.js`**: Handles login, logout, password resets, and user roles. **Impact:** Secures the app.
*   **`api.js`**: A wrapper for Firestore database commands (like `fetchDoc` or `queryCollection`). **Impact:** Centralizes all database read/write actions so if the database structure changes, you only update this one file.
*   **`router.js`**: Contains `initRouteGuard()`. **Impact:** Before a page loads, this script checks if the user is logged in. If a patient tries to access a doctor page, the router redirects them.

### UI & UX Modules
*   **`ui.js`**: Contains helper functions for formatting dates, creating avatars, toggling the sidebar, and rendering empty states. **Impact:** Keeps the user interface consistent and reduces clutter in feature-specific scripts.
*   **`modal.js`**: Logic for opening and closing pop-up windows (modals).
*   **`toast.js`**: Logic for showing temporary success/error notifications (toast messages) at the top or bottom of the screen.

---

## 📁 `public/js/doctor/` & `public/js/patient/` (Feature Logic)
These folders contain the JavaScript files that bind directly to specific HTML pages. 

### How they are used (Example: `patients.js`):
When a doctor navigates to `doctor/patients.html`, that HTML file includes a `<script src="../js/doctor/patients.js"></script>` tag. 

**Here is the lifecycle (The "How" and "Why"):**
1.  **`patients.js`** starts and immediately calls `router.js` to ensure the user is a logged-in doctor.
2.  Once verified, it calls `ui.js` to set up the sidebar with the doctor's name.
3.  It then calls `api.js` to fetch all appointments tied to this doctor from the database.
4.  It processes that data and uses `ui.js` helper functions (like `formatDate`) to inject HTML cards into the page.
5.  If the doctor clicks a patient card, it uses `modal.js` to open a pop-up and fetches more specific data from `api.js`.

---

## 💡 Summary of Execution Flow (The "Why")

The architecture follows a strict separation of concerns to keep the codebase clean:
1.  **Views (HTML):** Define the structure (e.g., "Put a list here").
2.  **Controllers (Feature JS):** Get data and tell the view what to display (e.g., `doctor/patients.js`).
3.  **Services (Core JS):** Do the heavy lifting for the controllers (e.g., `api.js` talks to the DB, `ui.js` handles complex DOM manipulation).

This setup ensures that if you want to change how dates look across the entire app, you only change `ui.js`. If you want to change how appointments are saved, you only change `api.js`.
