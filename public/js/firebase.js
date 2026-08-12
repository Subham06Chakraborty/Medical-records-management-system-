/**
 * ============================================================
 * firebase.js — Firebase SDK Initialization
 * ============================================================
 * Initializes the Firebase app and exports the core services:
 * auth, db (Firestore), and storage.
 *
 * HOW TO CONFIGURE:
 * 1. Go to Firebase Console → Project Settings → Your Apps
 * 2. Copy the firebaseConfig object and replace the placeholder below.
 * ============================================================
 */

import { initializeApp }            from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth }                  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore }             from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getStorage }               from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';

// ─── Replace with your Firebase project configuration ───────
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID",
};


// ────────────────────────────────────────────────────────────

const app     = initializeApp(firebaseConfig);
const auth    = getAuth(app);
const db      = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
