# MediVault - MVP Architecture & Technical Design

This document details the architectural design of the MediVault Minimum Viable Product (MVP), highlighting the technology stack, directory structure, data flow, and database schema.

## 1. Technology Stack

- **Frontend Core**: Vanilla HTML5, CSS3, JavaScript (ES6 Modules). No heavyweight frameworks (React, Angular) are used to ensure maximum performance, ease of direct DOM manipulation, and lightning-fast load times.
- **Backend & Database**: Firebase (Firebase Auth for authentication, Cloud Firestore for NoSQL real-time data storage).
- **Hosting**: Firebase Hosting (static file serving).
- **Styling**: Custom CSS architecture using a strict token-based system (`tokens.css`), responsive layouts (`layout.css`), and micro-animations (`animations.css`).

## 2. Security & RBAC (Role-Based Access Control)

MediVault enforces a strict 10-domain isolation architecture. Users are routed to their isolated workspaces based on their authenticated role.

### The 10 Domains
1. **Patient**: Personal health records, appointment booking, prescriptions.
2. **Doctor**: Schedule management, patient history, test ordering, writing prescriptions.
3. **Admin**: Staff management, hospital overview, department management.
4. **Reception**: Patient registration, queue management, front-desk operations.
5. **Nurse**: Ward patient monitoring, vital signs logging, nursing tasks.
6. **Pharmacy**: Inventory management, stock orders, prescription fulfillment.
7. **Lab**: Clinical test requests processing, results entry.
8. **Radiology**: Diagnostic imaging requests, scan uploads.
9. **Billing**: Invoice generation, payment tracking, insurance claims.
10. **Ambulance**: Emergency dispatching, incident logs, vehicle tracking.

### Route Guarding (`router.js`)
Every protected HTML page is guarded by `router.js`, which checks the Firebase Auth state and the user's role from the `users` collection. If a user attempts to access a domain outside their role, they are instantly redirected.

## 3. Core JavaScript Architecture

The application logic is decoupled into centralized utilities to prevent code duplication and ensure secure data handling.

- **`api.js`**: The central nervous system for database interactions. It provides wrapper functions (`queryCollection`, `createDoc`, `updateDocument`) around Firebase SDKs.
  - *Security Feature*: Contains a recursive `sanitizeData()` function that automatically escapes HTML entities (`<`, `>`, `&`, `'`, `"`) from all Firestore reads before they hit the DOM, mitigating Cross-Site Scripting (XSS) vulnerabilities.
- **`auth.js`**: Handles user registration, login, logout, and password resets. It also safely orchestrates the dual-write required to create a Firebase Auth account alongside a Firestore profile document.
- **`ui.js`**: Contains shared DOM utilities, date formatters (`formatDate`, `timeAgo`), and currency formatters.
- **`seeder.js`**: A development utility that automatically seeds the Firestore database with initial mock data (appointments, vitals, inventory) on the very first application load, ensuring a complete "showcase" state for presentations.

## 4. Firestore Database Schema

The database uses a NoSQL document model optimized for fast read operations per domain.

### Core Collections
- **`users`**: The master registry for RBAC. Contains `{ uid, role, email, displayName }`.
- **`patients`**: Detailed patient profiles (demographics, emergency contacts).
- **`doctors`**: Doctor profiles (specialization, consultation fees, schedules).
- **`staff`**: Profiles for all other hospital staff (nurses, admins, receptionists).

### Operational Collections
- **`appointments`**: Links `patientId` and `doctorId`. Tracks status (scheduled, completed, cancelled).
- **`test_requests`**: Unified collection for both Lab (clinical) and Radiology (diagnostic) tests. Contains `resultNotes` when fulfilled.
- **`vitals`**: Time-series logs of patient vital signs (Heart Rate, BP, SpO2, Temp), primarily written by Nurses.
- **`inventory`**: Live tracking of pharmacy medications (stock count, price).
- **`invoices`**: Billing records linking patients to monetary amounts and payment statuses (paid, unpaid).
- **`dispatches`**: Ambulance emergency logs (location, vehicle assigned, status).

## 5. Data Flow execution

1. **Write**: User submits a form (e.g., Log Vitals) → Domain script (`vitals.js`) extracts data → calls `createDoc('vitals', data)` in `api.js` → Firebase Firestore writes document.
2. **Read**: Domain script calls `queryCollection('vitals')` → `api.js` fetches data from Firestore → `api.js` runs data through `sanitizeData()` → Returns clean array to domain script.
3. **Render**: Domain script maps the clean array into HTML templates (using `${...}` interpolation) → Injects into `innerHTML` of the target DOM element.
