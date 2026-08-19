import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyBfjifnfJg3BNBvnoISxDFM5Iu0zrXgQhA",
  authDomain: "medivault-ccede.firebaseapp.com",
  projectId: "medivault-ccede",
  storageBucket: "medivault-ccede.firebasestorage.app",
  messagingSenderId: "15572198774",
  appId: "1:15572198774:web:db8c05c91a5f2e1e778657"
};

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)
