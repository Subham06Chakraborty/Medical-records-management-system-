/**
 * ============================================================
 * api.js — Firestore CRUD Helpers
 * ============================================================
 * Provides typed, error-handled wrappers around Firestore
 * operations used throughout MediVault.
 * All functions are async and throw on error.
 * ============================================================
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  onSnapshot,
  Timestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

import { db } from './firebase.js';

/* ============================================================
 *  SECURITY: XSS SANITIZATION
 * ============================================================ */

/**
 * Recursively HTML-escapes string values to prevent Cross-Site Scripting (XSS).
 * By sanitizing data immediately upon reading from Firestore, we safely protect 
 * all .innerHTML DOM injections across the entire project.
 */
export function sanitizeData(data) {
  if (typeof data === 'string') {
    return data.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag]));
  }
  if (data && typeof data === 'object') {
    if (data instanceof Timestamp) return data;
    if (Array.isArray(data)) return data.map(sanitizeData);
    
    const sanitized = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        // Exclude raw URLs that should not be encoded
        if (['fileUrl', 'profilePhoto', 'url'].includes(key)) {
          sanitized[key] = data[key];
        } else {
          sanitized[key] = sanitizeData(data[key]);
        }
      }
    }
    return sanitized;
  }
  return data;
}

/* ============================================================
 *  DOCUMENT OPERATIONS
 * ============================================================ */

/**
 * Fetch a single document by path.
 * @param {string} collectionName
 * @param {string} docId
 * @returns {Promise<object|null>} Document data with id, or null
 */
export async function fetchDoc(collectionName, docId) {
  const snap = await getDoc(doc(db, collectionName, docId));
  if (!snap.exists()) return null;
  return sanitizeData({ id: snap.id, ...snap.data() });
}

/**
 * Create or overwrite a document at a specific ID.
 * @param {string} collectionName
 * @param {string} docId
 * @param {object} data
 */
export async function setDocument(collectionName, docId, data) {
  await setDoc(doc(db, collectionName, docId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Create a new document with an auto-generated ID.
 * @param {string} collectionName
 * @param {object} data
 * @returns {Promise<string>} New document ID
 */
export async function createDoc(collectionName, data) {
  const docRef = await addDoc(collection(db, collectionName), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Partially update an existing document.
 * @param {string} collectionName
 * @param {string} docId
 * @param {object} updates
 */
export async function updateDocument(collectionName, docId, updates) {
  await updateDoc(doc(db, collectionName, docId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete a document by ID.
 * @param {string} collectionName
 * @param {string} docId
 */
export async function deleteDocument(collectionName, docId) {
  await deleteDoc(doc(db, collectionName, docId));
}

/* ============================================================
 *  COLLECTION QUERIES
 * ============================================================ */

/**
 * Query a collection with optional filters, ordering, and pagination.
 *
 * @param {string} collectionName
 * @param {object} options
 * @param {Array}  options.filters  - [{ field, op, value }, ...]
 * @param {string} options.orderField  - Field to order by
 * @param {string} options.orderDir    - 'asc' | 'desc'
 * @param {number} options.limitCount  - Max results
 * @param {object} options.after       - Firestore cursor for pagination
 * @returns {Promise<Array<object>>}
 */
export async function queryCollection(collectionName, {
  filters    = [],
  orderField = null,
  orderDir   = 'desc',
  limitCount = 50,
  after      = null,
} = {}) {
  let q = collection(db, collectionName);
  const constraints = [];

  filters.forEach(({ field, op, value }) => {
    constraints.push(where(field, op, value));
  });

  if (orderField) {
    constraints.push(orderBy(orderField, orderDir));
  }

  if (limitCount) {
    constraints.push(limit(limitCount));
  }

  if (after) {
    constraints.push(startAfter(after));
  }

  const snap = await getDocs(query(q, ...constraints));
  return snap.docs.map((d) => sanitizeData({ id: d.id, ...d.data() }));
}

/**
 * Fetch all documents in a collection (use with care on large sets).
 * @param {string} collectionName
 * @returns {Promise<Array<object>>}
 */
export async function fetchAll(collectionName) {
  const snap = await getDocs(collection(db, collectionName));
  return snap.docs.map((d) => sanitizeData({ id: d.id, ...d.data() }));
}

/* ============================================================
 *  REAL-TIME SUBSCRIPTIONS
 * ============================================================ */

/**
 * Subscribe to real-time updates on a collection query.
 *
 * @param {string} collectionName
 * @param {object} options - Same as queryCollection options
 * @param {function} onData - Callback with array of docs
 * @param {function} onError - Error callback
 * @returns {function} Unsubscribe function
 */
export function subscribeToQuery(collectionName, {
  filters    = [],
  orderField = null,
  orderDir   = 'desc',
  limitCount = 50,
} = {}, onData, onError) {
  const constraints = [];

  filters.forEach(({ field, op, value }) => {
    constraints.push(where(field, op, value));
  });

  if (orderField) {
    constraints.push(orderBy(orderField, orderDir));
  }

  if (limitCount) {
    constraints.push(limit(limitCount));
  }

  const q = query(collection(db, collectionName), ...constraints);

  return onSnapshot(q,
    (snap) => onData(snap.docs.map((d) => sanitizeData({ id: d.id, ...d.data() }))),
    onError
  );
}

/**
 * Subscribe to real-time updates on a single document.
 * @param {string} collectionName
 * @param {string} docId
 * @param {function} onData  - Callback with doc data or null
 * @param {function} onError
 * @returns {function} Unsubscribe function
 */
export function subscribeToDoc(collectionName, docId, onData, onError) {
  return onSnapshot(
    doc(db, collectionName, docId),
    (snap) => onData(snap.exists() ? sanitizeData({ id: snap.id, ...snap.data() }) : null),
    onError
  );
}

/* ============================================================
 *  TIMESTAMP UTILITIES
 * ============================================================ */

/**
 * Convert a Firestore Timestamp or ISO string to a JS Date.
 * @param {any} value
 * @returns {Date|null}
 */
export function toDate(value) {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value?.seconds) return new Date(value.seconds * 1000);
  if (typeof value === 'string') return new Date(value);
  return null;
}

/** @returns {object} Firestore server timestamp */
export { serverTimestamp };
