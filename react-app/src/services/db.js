import { collection, doc, setDoc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore'
import { db } from '../lib/firebase'

// ── 1. USERS & PROFILES ──────────────────────────────────────────────
export const createUserProfile = async (uid, data) => {
  await setDoc(doc(db, 'users', uid), data)
}

export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? snap.data() : null
}

// ── 2. PHARMACY (Inventory & Prescriptions) ─────────────────────────
export const getInventoryStream = (callback) => {
  const q = query(collection(db, 'inventory'), orderBy('itemName'))
  return onSnapshot(q, (snap) => {
    const items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(items)
  })
}

export const getPendingPrescriptionsStream = (callback) => {
  const q = query(collection(db, 'prescriptions'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'))
  return onSnapshot(q, (snap) => {
    const rx = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(rx)
  })
}

export const updatePrescriptionStatus = async (rxId, status) => {
  await updateDoc(doc(db, 'prescriptions', rxId), { status, updatedAt: new Date() })
}

// ── 3. LABORATORY ────────────────────────────────────────────────────
export const getLabRequestsStream = (status, callback) => {
  const q = query(collection(db, 'lab_requests'), where('status', '==', status), orderBy('createdAt', 'desc'))
  return onSnapshot(q, (snap) => {
    const requests = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(requests)
  })
}

// ── 4. APPOINTMENTS (Reception, Doctor, Patient) ─────────────────────
export const getAppointmentsStream = (role, id, callback) => {
  // If role is doctor, get doctor's appointments; if patient, patient's appointments.
  const field = role === 'doctor' ? 'doctorId' : (role === 'patient' ? 'patientId' : null)
  let q;
  if (field) {
    q = query(collection(db, 'appointments'), where(field, '==', id), orderBy('date', 'asc'))
  } else {
    // Reception sees all
    q = query(collection(db, 'appointments'), orderBy('date', 'asc'), limit(50))
  }
  
  return onSnapshot(q, (snap) => {
    const appts = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(appts)
  })
}

// ── 5. BILLING ───────────────────────────────────────────────────────
export const getInvoicesStream = (status, callback) => {
  const q = query(collection(db, 'invoices'), where('status', '==', status), orderBy('createdAt', 'desc'))
  return onSnapshot(q, (snap) => {
    const invoices = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(invoices)
  })
}

// ── 6. AMBULANCE ─────────────────────────────────────────────────────
export const getEmergenciesStream = (callback) => {
  const q = query(collection(db, 'emergencies'), where('status', '==', 'dispatched'))
  return onSnapshot(q, (snap) => {
    const emergencies = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    callback(emergencies)
  })
}

// ── 7. SEED DATA HELPERS (For testing UI quickly) ────────────────────
// Run this once to populate charts with test data
export const seedTestData = async () => {
  try {
    const invRef = collection(db, 'inventory')
    await addDoc(invRef, { itemName: 'Paracetamol', category: 'medicine', quantity: 500, unitPrice: 2, reorderLevel: 100 })
    await addDoc(invRef, { itemName: 'Amoxicillin', category: 'medicine', quantity: 45, unitPrice: 5, reorderLevel: 50 })
    
    const rxRef = collection(db, 'prescriptions')
    await addDoc(rxRef, { patientName: 'John Doe', doctorName: 'Smith', status: 'pending', createdAt: new Date() })
    await addDoc(rxRef, { patientName: 'Jane Smith', doctorName: 'Jones', status: 'pending', createdAt: new Date() })

    console.log("Seeding complete.")
  } catch (err) {
    console.error("Seeding failed", err)
  }
}
