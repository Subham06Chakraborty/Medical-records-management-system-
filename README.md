# MediVault 🏥
**Digital Health Record Management System — Firebase Static Hosting**

[![Firebase Hosting](https://img.shields.io/badge/Firebase-Hosting-orange?logo=firebase)](https://firebase.google.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 🚀 Tech Stack

| Layer       | Technology                              |
|-------------|----------------------------------------|
| Hosting     | Firebase Static Hosting                |
| Database    | Cloud Firestore                        |
| Auth        | Firebase Authentication (Email/Password) |
| Storage     | Firebase Storage (photos + reports)    |
| Frontend    | Vanilla HTML + CSS + JS (ES Modules)   |
| Design      | Custom dark-mode design system         |

---

## 📁 Project Structure

```
medivault/
├── public/                 # Firebase Hosting root
│   ├── index.html          # Landing/Login/Register page
│   │
│   ├── patient/            # Patient-facing pages
│   │   ├── index.html          # Patient dashboard
│   │   ├── profile.html
│   │   ├── appointments.html
│   │   ├── health-records.html
│   │   ├── prescriptions.html
│   │   ├── reports.html
│   │   ├── consultations.html
│   │   ├── notifications.html
│   │   └── emergency.html
│   │
│   ├── doctor/             # Doctor-facing pages
│   │   ├── index.html          # Doctor dashboard
│   │   ├── profile.html
│   │   ├── appointments.html
│   │   ├── patients.html
│   │   ├── consultations.html
│   │   ├── prescriptions.html
│   │   ├── test-requests.html
│   │   ├── reports.html
│   │   └── notifications.html
│   │
│   ├── css/                # Design system CSS
│   │   ├── tokens.css          # CSS custom properties
│   │   ├── base.css            # Reset + typography
│   │   ├── layout.css          # Sidebar + navbar + grid
│   │   ├── components.css      # All UI components
│   │   └── responsive.css      # Mobile breakpoints
│   │
│   ├── js/                 # JavaScript modules (ES Modules)
│   │   ├── firebase.js         # Firebase SDK init
│   │   ├── auth.js             # Firebase Auth helpers
│   │   ├── router.js           # Client-side route guard
│   │   ├── api.js              # Firestore CRUD helpers
│   │   ├── ui.js               # DOM + UI utilities
│   │   ├── modal.js            # Modal controller
│   │   ├── toast.js            # Toast notifications
│   │   │
│   │   ├── patient/            # Patient-specific JS
│   │   │   ├── dashboard.js
│   │   │   ├── profile.js
│   │   │   ├── appointments.js
│   │   │   ├── health-records.js
│   │   │   ├── prescriptions.js
│   │   │   └── reports.js
│   │   │
│   │   └── doctor/             # Doctor-specific JS
│   │       ├── dashboard.js
│   │       ├── profile.js
│   │       ├── appointments.js
│   │       ├── patients.js
│   │       ├── consultations.js
│   │       ├── prescriptions.js
│   │       ├── test-requests.js
│   │       ├── reports.js
│   │       └── notifications.js
│   │
│   ├── assets/
│   │   ├── images/
│   │   ├── icons/
│   │   └── fonts/
│   │
│   └── components/
│       └── sidebar.html        # Sidebar snippet reference
│
├── firebase.json           # Firebase Hosting + Firestore + Storage config
├── .firebaserc             # Firebase project alias
├── firestore.rules         # Firestore security rules
├── firestore.indexes.json  # Composite indexes
├── storage.rules           # Firebase Storage rules
├── _archive/               # Old Express backend (reference only)
└── README.md
```

---

## ⚙️ Setup

### 1. Create a Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication → Email/Password**
4. Enable **Cloud Firestore** (start in production mode)
5. Enable **Storage**
6. Register a **Web App** and copy the config

### 2. Configure Firebase

Open `public/js/firebase.js` and replace the placeholder config:

```js
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID",
};
```

Also update `.firebaserc`:
```json
{
  "projects": {
    "default": "YOUR_FIREBASE_PROJECT_ID"
  }
}
```

### 3. Install Firebase CLI

```bash
npm install -g firebase-tools
firebase login
```

### 4. Deploy Firestore Rules + Indexes

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

### 5. Serve Locally

```bash
firebase serve
```
Visit `http://localhost:5000`

### 6. Deploy to Production

```bash
firebase deploy --only hosting
```

---

## 🔐 Firestore Data Model

| Collection        | Description                              |
|-------------------|------------------------------------------|
| `/users/{uid}`    | User role document (patient/doctor)      |
| `/patients/{uid}` | Patient profile, medicalInfo, emergency  |
| `/doctors/{uid}`  | Doctor profile, professional, availability|
| `/appointments/{id}` | Appointments between patient & doctor |
| `/consultations/{id}` | Doctor consultation notes           |
| `/prescriptions/{id}` | Prescriptions with medicines list    |
| `/labRequests/{id}`   | Lab/diagnostic test requests         |
| `/labReports/{id}`    | Uploaded test reports with file URL  |
| `/notifications/{id}` | In-app notifications                 |
| `/consentRecords/{id}` | Patient consent records             |
| `/emergencyCards/{token}` | Public emergency info (no auth) |

---

## 👥 User Roles

| Role    | Access                                                    |
|---------|-----------------------------------------------------------|
| Patient | Book appointments, view prescriptions/reports, emergency card |
| Doctor  | Manage appointments, write consultations, issue prescriptions |

---

## 📱 Features

### Patient
- 🔐 Register/Login with email verification
- 📅 Book appointments with doctors (search by name/specialization)
- 💊 View prescriptions and medicines
- 📋 View health records and consultation notes
- 📄 Download lab reports
- 🔔 Real-time notifications
- ⚡ Emergency card with shareable link

### Doctor
- 📅 Manage appointment requests (confirm/reject/complete)
- 👥 View patient profiles and medical history
- 💬 Write and finalize consultation notes
- 💊 Issue prescriptions with medicine tables
- 🔬 Request lab/diagnostic tests
- 📁 Upload reports to Firebase Storage

---

## 🏗️ Architecture

```
Browser ←→ Firebase Auth ←→ Cloud Firestore
              ↑
         Firebase Storage (photos, reports)
              ↑
         Firebase Hosting (static HTML/JS/CSS)
```

No backend server required. All logic runs in the browser using Firebase SDKs loaded directly from the CDN (no build step).

---

## 📝 License

MIT © MediVault Team — SIH25083
