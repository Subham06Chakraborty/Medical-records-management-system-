# MediVault — Full System Architecture

## Overview

MediVault is a **client-side hospital management system** built with Vanilla HTML/CSS/JS and powered by Firebase. It operates as a pure static web app with no backend server — all logic runs in the browser and talks directly to Firebase services.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla HTML5, CSS3, ES6 Modules (no frameworks) |
| **Auth** | Firebase Authentication (email/password) |
| **Database** | Cloud Firestore (NoSQL) |
| **Storage** | Firebase Storage (PDFs, images) |
| **Hosting** | Firebase Hosting (static files) |
| **Indexes** | `firestore.indexes.json` (24 composite indexes) |

---

## 2. Directory Structure

```
MediVault/
├── firebase.json               # Hosting + Firestore deploy config
├── firestore.rules             # Security rules (RBAC enforcement)
├── firestore.indexes.json      # Composite query indexes (24 total)
├── storage.rules               # Firebase Storage access rules
└── public/                     # Everything served to the browser
    ├── index.html              # Landing / Login page
    ├── auth.html               # Unified auth page (login + register)
    ├── 404.html                # Error page
    ├── css/
    │   ├── tokens.css          # CSS custom properties (colors, spacing, typography)
    │   ├── base.css            # Resets + global element styles
    │   ├── layout.css          # Sidebar, grid, responsive layouts
    │   ├── components.css      # Cards, buttons, badges, forms, tables
    │   └── animations.css      # Micro-animations, transitions
    ├── js/                     # Core application logic
    │   ├── firebase.js         # Firebase app init + exports (db, auth, storage)
    │   ├── auth.js             # Login, register, logout, password reset, onAuthChange
    │   ├── api.js              # Firestore CRUD wrappers + XSS sanitizer
    │   ├── router.js           # Auth guard + role-based routing
    │   ├── ui.js               # Shared DOM helpers, formatters, sidebar, tabs
    │   ├── modal.js            # Modal open/close, confirmDialog utility
    │   ├── toast.js            # Toast notification system
    │   ├── animations.js       # Role-based theme animations
    │   ├── logger.js           # Console logging utility
    │   ├── validator.js        # Form validation helpers
    │   ├── rateLimiter.js      # Client-side rate limiting
    │   ├── seeder.js           # Dev: seeds Firestore with mock data on first load
    │   ├── logic.js            # Shared business logic utilities
    │   ├── config.js           # App config (Cloudinary, etc.)
    │   ├── doctor/             appointments.js, consultations.js, dashboard.js,
    │   │                       notifications.js, patients.js, prescriptions.js,
    │   │                       profile.js, reports.js, test-requests.js
    │   ├── patient/            appointments.js, consultation.js, dashboard.js,
    │   │                       health-records.js, prescriptions.js, profile.js, reports.js
    │   ├── admin/              dashboard.js, staff.js
    │   ├── pharmacy/           dashboard.js, inventory.js
    │   ├── lab/                dashboard.js, requests.js
    │   ├── billing/            dashboard.js, invoices.js
    │   ├── reception/          dashboard.js
    │   ├── radiology/          dashboard.js
    │   ├── nurse/
    │   └── ambulance/          dashboard.js
    ├── doctor/   patient/   admin/   pharmacy/   lab/
    ├── billing/  reception/ radiology/ nurse/   ambulance/
    ├── assets/                 # Static assets (icons, images)
    └── components/             # Shared HTML components
```

---

## 3. Security & RBAC (Role-Based Access Control)

MediVault enforces a **10-domain isolation architecture**. Each role has its own folder, HTML pages, and JS scripts. `router.js` enforces isolation — wrong-role access triggers an immediate redirect.

### The 10 Domains
| # | Role | Primary Responsibilities |
|---|---|---|
| 1 | **Patient** | Health records, appointment booking, prescriptions |
| 2 | **Doctor** | Schedule, patient history, test ordering, prescriptions |
| 3 | **Admin** | Staff management, hospital overview |
| 4 | **Reception** | Patient registration, queue management |
| 5 | **Nurse** | Ward monitoring, vitals logging |
| 6 | **Pharmacy** | Inventory, prescription fulfillment |
| 7 | **Lab** | Test requests processing, results entry |
| 8 | **Radiology** | Imaging requests, scan uploads |
| 9 | **Billing** | Invoice generation, payment tracking |
| 10 | **Ambulance** | Emergency dispatching, incident logs |

### Route Guard Flow
```
User opens page
  → router.js: showPageLoader()
  → onAuthChange (auth.js)
      Not signed in → redirect to /index.html
      Signed in     → read role from Firestore users/{uid}
          On login page  → redirect to /{role}/index.html
          Wrong role     → redirect to /{role}/index.html
          Correct role   → hidePageLoader(), resolve({ user, userData })
```

---

## 4. Core Module Relationships

```
HTML Page
  └── Feature Script (e.g. doctor/patients.js)
        ├── router.js → auth.js → Firebase Auth SDK
        ├── api.js → Firestore SDK → Cloud Firestore
        │     └── sanitizeData() → DOM injection
        ├── ui.js (formatDate, statusBadge, initSidebar, renderEmptyState)
        ├── modal.js (openModal, closeModal, confirmDialog)
        └── toast.js (toast.success, toast.error, toast.warning)
```

---

## 5. Data Flow

### Read (Fetch & Render)
```
Feature Script
  → api.queryCollection('collection', { filters, orderField, orderDir, limitCount })
    → Firestore SDK: getDocs(query(collection, ...constraints))
    → api.sanitizeData() — recursively escapes XSS from all string fields
  → maps clean array → HTML template string
  → injects into element.innerHTML
```

### Write (Form Submit)
```
User submits form
  → Feature Script extracts + validates field values
  → api.createDoc('collection', data)
    → Firestore SDK: addDoc(collection, { ...data, createdAt: serverTimestamp() })
  → toast.success() shown
  → page re-renders (loadXxx() called again)
```

### Auth Flow
```
User enters email + password → auth.js: signInWithEmailAndPassword()
  → onAuthChange fires
  → router.js reads role from Firestore users/{uid}
  → redirects to /{role}/index.html
```

---

## 6. Firestore Database Schema

### Identity & Access
| Collection | Key Fields | Purpose |
|---|---|---|
| `users` | `uid, role, email, displayName` | Master RBAC registry |
| `patients` | `uid, patient_UserId, profile{}, medicalInfo{}, emergencyContact{}` | Patient profiles |
| `doctors` | `uid, profile{}, professional{specialization, consultationFee}` | Doctor profiles |
| `staff` | `role, profile{}, isApproved, createdAt` | Non-doctor, non-patient staff |

### Clinical Operations
| Collection | Key Fields | Purpose |
|---|---|---|
| `appointments` | `patientId, patientName, doctorId, doctorName, date, time, status, reason, createdAt` | Full appointment lifecycle |
| `consultations` | `patientId, patientUid, patient_UserId, patientName, doctorId, doctorName, diagnosis, treatment, notes, status, createdAt` | Doctor consultation notes |
| `prescriptions` | `patientId, patientUid, patient_UserId, patientName, doctorId, doctorName, medicines[], diagnosis, notes, status, fileUrl, createdAt` | Dual prescription system |
| `test_requests` | `patientId, doctorId, doctorName, testName, testType, status, resultNotes, createdAt` | Lab + Radiology requests unified |
| `labRequests` | `patientId, patientName, doctorId, doctorName, testName, status, notes, createdAt` | Doctor-initiated lab requests |
| `labReports` | `patientId, patientName, doctorId, doctorName, fileUrl, requestId, testName, notes, createdAt` | Uploaded lab report files |
| `vitals` | `patientId, heartRate, bloodPressure, spO2, temperature, createdAt` | Nurse-logged vital signs |

### Admin & Operational
| Collection | Key Fields | Purpose |
|---|---|---|
| `notifications` | `userId, title, message, isRead, createdAt` | In-app notification feed |
| `invoices` | `patientName, type, amount, status, insuranceClaim, generatedAt, paidAt` | Billing records |
| `inventory` | `itemName, category, quantity, price, lastRestocked` | Pharmacy stock tracking |
| `queue` | `patientName, purpose, status, createdAt` | Reception live patient queue |
| `dispatches` | `status, location, vehicle, createdAt` | Ambulance emergency logs |

---

## 7. Firestore Composite Indexes (24 total)

All `where()` + `orderBy()` queries on different fields require a composite index. Deployed via `firestore.indexes.json`.

| Collection | Fields | Direction |
|---|---|---|
| `appointments` | `patientId`, `createdAt` | ASC, DESC |
| `appointments` | `doctorId`, `createdAt` | ASC, DESC |
| `appointments` | `doctorId`, `date`, `status` | ASC, ASC, ASC |
| `appointments` | `patientId`, `doctorId`, `createdAt` | ASC, ASC, DESC |
| `appointments` | `date`, `time` | ASC, ASC |
| `notifications` | `userId`, `createdAt` | ASC, DESC |
| `notifications` | `userId`, `isRead`, `createdAt` | ASC, ASC, DESC |
| `prescriptions` | `patientId`, `createdAt` | ASC, DESC |
| `prescriptions` | `patientUid`, `createdAt` | ASC, DESC |
| `prescriptions` | `doctorId`, `createdAt` | ASC, DESC |
| `prescriptions` | `patientId`, `doctorId`, `createdAt` | ASC, ASC, DESC |
| `prescriptions` | `patientUid`, `doctorId`, `createdAt` | ASC, ASC, DESC |
| `prescriptions` | `status`, `createdAt` | ASC, DESC |
| `consultations` | `patientId`, `createdAt` | ASC, DESC |
| `consultations` | `patientUid`, `createdAt` | ASC, DESC |
| `consultations` | `doctorId`, `createdAt` | ASC, DESC |
| `labRequests` | `patientId`, `createdAt` | ASC, DESC |
| `labRequests` | `doctorId`, `createdAt` | ASC, DESC |
| `labReports` | `patientId`, `createdAt` | ASC, DESC |
| `labReports` | `doctorId`, `createdAt` | ASC, DESC |
| `test_requests` | `doctorId`, `createdAt` | ASC, DESC |
| `test_requests` | `status`, `createdAt` | ASC, DESC |
| `invoices` | `status`, `generatedAt` | ASC, DESC |
| `queue` | `status`, `createdAt` | ASC, ASC |

---

## 8. Security Model

### Firestore Security Rules (`firestore.rules`)
- Patients read/write only their own documents
- Doctors access patient data scoped to their appointments
- Admin has broad access across all collections
- Staff roles (pharmacy, lab, billing, etc.) access only their domain collections

### XSS Protection — `api.js → sanitizeData()`
Every document read from Firestore passes through `sanitizeData()` before touching the DOM. It recursively escapes `<`, `>`, `&`, `"`, `'` from all string fields — preventing stored XSS attacks via malicious database entries.

### Client-Side Rate Limiting — `rateLimiter.js`
Prevents form spam and brute-force on auth endpoints.

---

## 9. Dual Prescription System

Both types are stored in the same `prescriptions` collection but use different identifier fields:

| Type | Identifier Field | Created By | Contains |
|---|---|---|---|
| **Digital Rx** | `patientUid` | Doctor via `doctor/prescriptions.js` | `medicines[]`, `diagnosis`, `notes` |
| **Uploaded Rx** | `patientId` | Patient file upload | `fileUrl` (PDF/image in Firebase Storage) |

Both are fetched in parallel, merged via a `Map` (deduped by `id`), sorted newest-first, then rendered.

---

## 10. Seeder (`seeder.js`)

Called automatically by `router.js` on every page load. Checks a Firestore sentinel document — if the DB is empty/uninitialized, it writes mock data (appointments, vitals, inventory items, staff profiles) so the app has real content for demos. Subsequent loads skip seeding entirely (no-op).
