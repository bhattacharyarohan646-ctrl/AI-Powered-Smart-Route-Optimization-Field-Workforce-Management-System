import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  increment,
  startAfter,
  documentId,
} from 'firebase/firestore';
import { getFirestoreDB, isFirebaseConfigured, assertFirebaseReady } from './config';

/**
 * Firestore service layer - generic CRUD with safe fallbacks.
 * In mock mode, callers use the mock service instead.
 */

const requireFirestore = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firestore is not configured. Set VITE_APP_MODE=live and provide Firebase keys.');
  }
  const db = getFirestoreDB();
  if (!db || db.type !== 'firestore') {
    throw new Error('Firestore not initialized or running in mock mode without configuration.');
  }
  return db;
};

export const COLLECTIONS = Object.freeze([
  'users', 'salesmen', 'customers', 'deliveries', 'routes', 'route_history', 'tasks',
  'live_locations', 'attendance', 'vehicles', 'notifications', 'reports', 'analytics',
  'salesman_performance', 'ai_route_history', 'settings', 'activity_logs',
]);

function currentUserId() {
  return assertFirebaseReady().auth?.currentUser?.uid || null;
}

export function createAuditedDocument(data, { status = 'active', createdBy = data?.createdBy || currentUserId() } = {}) {
  if (!createdBy) throw new Error('An authenticated user is required.');
  return { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy, status, isDeleted: false, version: 1 };
}

export function createAuditedUpdate(data) {
  const immutable = new Set(['createdAt', 'createdBy', 'version']);
  const payload = { ...data };
  immutable.forEach((key) => { delete payload[key]; });
  return { ...payload, updatedAt: serverTimestamp(), version: increment(1) };
}

export async function getCollection(collectionName) {
  const db = requireFirestore();
  if (!db) return [];
  const snapshot = await getDocs(collection(db, collectionName));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getDocument(collectionName, id) {
  const db = requireFirestore();
  if (!db) return null;
  const snap = await getDoc(doc(db, collectionName, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function addToCollection(collectionName, data) {
  const db = requireFirestore();
  const audited = createAuditedDocument(data);
  const ref = await addDoc(collection(db, collectionName), audited);
  return { id: ref.id, ...data };
}

export async function setDocument(collectionName, id, data) {
  const db = requireFirestore();
  if (!db) return { id, ...data };
  const existing = await getDoc(doc(db, collectionName, id));
  const payload = existing.exists() ? createAuditedUpdate(data) : createAuditedDocument(data);
  await setDoc(doc(db, collectionName, id), payload, { merge: true });
  return { id, ...data };
}

export async function updateDocument(collectionName, id, data) {
  const db = requireFirestore();
  if (!db) return { id, ...data };
  await updateDoc(doc(db, collectionName, id), createAuditedUpdate(data));
  return { id, ...data };
}

export async function removeDocument(collectionName, id) {
  const db = requireFirestore();
  if (!db) return id;
  // Retain auditability and prevent accidental destructive deletion.
  await updateDoc(doc(db, collectionName, id), createAuditedUpdate({ isDeleted: true, status: 'deleted' }));
  return id;
}

export async function queryCollection(collectionName, constraints = []) {
  const db = requireFirestore();
  if (!db) return [];
  const q = query(collection(db, collectionName), ...constraints);
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getPage(collectionName, { constraints = [], pageSize = 25, cursor } = {}) {
  const db = requireFirestore();
  if (!db) return { items: [], cursor: null };
  const pagination = [limit(Math.min(Math.max(pageSize, 1), 100))];
  if (cursor) pagination.unshift(startAfter(cursor));
  const snapshot = await getDocs(query(collection(db, collectionName), ...constraints, ...pagination));
  return { items: snapshot.docs.map((item) => ({ id: item.id, ...item.data() })), cursor: snapshot.docs.at(-1) || null };
}

export {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  increment,
  startAfter,
  documentId,
};
