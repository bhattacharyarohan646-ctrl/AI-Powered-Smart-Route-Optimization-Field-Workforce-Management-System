/**
 * RouteMind AI — Enterprise Firestore Service Layer.
 *
 * Provides a clean, reusable data-access API over Firestore with:
 *   - Audited document creation/updates (schema.js)
 *   - Real-time subscriptions (onSnapshot)
 *   - Pagination with cursors
 *   - Soft deletes (audit-safe)
 *   - Offline persistence support (multi-tab IndexedDB)
 *   - Role-aware query builders
 *
 * All business logic stays out of the UI; components consume this service.
 */
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { getFirestoreDB, isFirebaseConfigured } from './config';
import { COLLECTIONS, QUERY_LIMITS } from '../constants/firebase';
import { createAuditedDocument, createAuditedUpdate, createSoftDeletePayload, currentUserId } from './schema';

const requireDb = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firestore is not configured. Set VITE_APP_MODE=live and provide Firebase keys.');
  }
  const db = getFirestoreDB();
  if (!db || db.type !== 'firestore') throw new Error('Firestore is not initialized.');
  return db;
};

const mapSnapshot = (snapshot) =>
  snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

/**
 * Get a single document by ID.
 * @param {string} collectionName
 * @param {string} id
 * @returns {Promise<object|null>}
 */
export async function getById(collectionName, id) {
  const db = requireDb();
  const snap = await getDoc(doc(db, collectionName, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/**
 * Get all documents in a collection (optionally filtered).
 * @param {string} collectionName
 * @param {Array} constraints - Firestore query constraints
 * @returns {Promise<Array<object>>}
 */
export async function getMany(collectionName, constraints = []) {
  const db = requireDb();
  const q = query(collection(db, collectionName), ...constraints);
  const snapshot = await getDocs(q);
  return mapSnapshot(snapshot);
}

/**
 * Create a new document with an auto-generated ID.
 * @param {string} collectionName
 * @param {object} data
 * @param {object} [options]
 * @returns {Promise<object>} created document
 */
export async function create(collectionName, data, options = {}) {
  const db = requireDb();
  const audited = createAuditedDocument(data, options);
  const ref = await addDoc(collection(db, collectionName), audited);
  return { id: ref.id, ...data };
}

/**
 * Create or overwrite a document at a known ID (e.g. users/{uid}).
 * @param {string} collectionName
 * @param {string} id
 * @param {object} data
 * @param {object} [options]
 * @returns {Promise<object>}
 */
export async function setById(collectionName, id, data, options = {}) {
  const db = requireDb();
  const existing = await getDoc(doc(db, collectionName, id));
  const payload = existing.exists()
    ? createAuditedUpdate(data, { version: existing.data().version || 1 })
    : createAuditedDocument(data, options);
  await setDoc(doc(db, collectionName, id), payload, { merge: true });
  return { id, ...data };
}

/**
 * Update an existing document (audited, versioned).
 * @param {string} collectionName
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function update(collectionName, id, data) {
  const db = requireDb();
  const ref = doc(db, collectionName, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Document ${collectionName}/${id} does not exist.`);
  const payload = createAuditedUpdate(data, { version: snap.data().version || 1 });
  await updateDoc(ref, payload);
  return { id, ...data };
}

/**
 * Soft-delete a document (sets isDeleted=true, status='deleted').
 * @param {string} collectionName
 * @param {string} id
 * @returns {Promise<string>} id
 */
export async function softDelete(collectionName, id) {
  const db = requireDb();
  const ref = doc(db, collectionName, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Document ${collectionName}/${id} does not exist.`);
  const payload = createSoftDeletePayload({ version: snap.data().version || 1 });
  await updateDoc(ref, payload);
  return id;
}

/**
 * Paginated query with cursor support.
 * @param {string} collectionName
 * @param {object} [options]
 * @param {Array} [options.constraints]
 * @param {number} [options.pageSize]
 * @param {object} [options.cursor] - last document from previous page
 * @returns {Promise<{items: Array<object>, cursor: object|null, hasMore: boolean}>}
 */
export async function getPage(collectionName, { constraints = [], pageSize = QUERY_LIMITS.DEFAULT_PAGE_SIZE, cursor } = {}) {
  const db = requireDb();
  const size = Math.min(Math.max(pageSize, 1), QUERY_LIMITS.MAX_PAGE_SIZE);
  const qs = [...constraints];
  if (cursor) qs.push(startAfter(cursor));
  qs.push(limit(size + 1)); // fetch one extra to detect hasMore
  const snapshot = await getDocs(query(collection(db, collectionName), ...qs));
  const docs = snapshot.docs;
  const hasMore = docs.length > size;
  const items = docs.slice(0, size).map((d) => ({ id: d.id, ...d.data() }));
  return { items, cursor: docs[size - 1] || null, hasMore };
}

/**
 * Subscribe to a single document in real time.
 * @param {string} collectionName
 * @param {string} id
 * @param {Function} onData - callback(doc|null)
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeDoc(collectionName, id, onData, onError) {
  const db = requireDb();
  return onSnapshot(
    doc(db, collectionName, id),
    (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    (error) => onError?.(error)
  );
}

/**
 * Subscribe to a collection query in real time.
 * @param {string} collectionName
 * @param {Array} constraints - Firestore query constraints
 * @param {Function} onData - callback(Array<object>)
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeQuery(collectionName, constraints, onData, onError) {
  const db = requireDb();
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snapshot) => onData(mapSnapshot(snapshot)),
    (error) => onError?.(error)
  );
}

/**
 * Execute a multi-document write atomically.
 * @param {Array<{op: 'set'|'update'|'delete', collection: string, id: string, data?: object}>} operations
 * @returns {Promise<void>}
 */
export async function runBatch(operations) {
  const db = requireDb();
  const batch = writeBatch(db);
  operations.forEach((op) => {
    const ref = doc(db, op.collection, op.id);
    if (op.op === 'set') batch.set(ref, op.data, { merge: true });
    else if (op.op === 'update') batch.update(ref, op.data);
    else if (op.op === 'delete') batch.delete(ref);
  });
  await batch.commit();
}

/**
 * Run a transaction with retry semantics.
 * @param {Function} updateFn - async (transaction) => value
 * @returns {Promise<*>}
 */
export async function runTransactionAsync(updateFn) {
  const db = requireDb();
  return runTransaction(db, updateFn);
}

/**
 * Role-aware query builders.
 */
export const queryBuilders = {
  deliveriesForSalesman: (salesmanId) => [
    where('salesmanId', '==', salesmanId),
    where('isDeleted', '==', false),
    orderBy('updatedAt', 'desc'),
  ],
  deliveriesForCustomer: (customerId) => [
    where('customerId', '==', customerId),
    where('isDeleted', '==', false),
    orderBy('updatedAt', 'desc'),
  ],
  tasksForSalesman: (salesmanId) => [
    where('salesmanId', '==', salesmanId),
    where('isDeleted', '==', false),
    orderBy('updatedAt', 'desc'),
  ],
  notificationsForUser: (recipientId) => [
    where('recipientId', '==', recipientId),
    where('isDeleted', '==', false),
    orderBy('createdAt', 'desc'),
    limit(QUERY_LIMITS.NOTIFICATION_LIMIT),
  ],
  liveLocationForSalesman: (salesmanId) => [
    where('salesmanId', '==', salesmanId),
    where('isDeleted', '==', false),
    orderBy('updatedAt', 'desc'),
    limit(1),
  ],
  activeRoutes: () => [
    where('isDeleted', '==', false),
    where('status', 'in', ['active', 'assigned', 'in_transit']),
    orderBy('updatedAt', 'desc'),
  ],
  attendanceForSalesman: (salesmanId) => [
    where('salesmanId', '==', salesmanId),
    where('isDeleted', '==', false),
    orderBy('date', 'desc'),
  ],
  performanceForSalesman: (salesmanId) => [
    where('salesmanId', '==', salesmanId),
    where('isDeleted', '==', false),
    orderBy('periodStart', 'desc'),
  ],
};

export const firestoreService = {
  getById,
  getMany,
  create,
  setById,
  update,
  softDelete,
  getPage,
  subscribeDoc,
  subscribeQuery,
  runBatch,
  runTransactionAsync,
  queryBuilders,
  serverTimestamp,
  currentUserId,
  COLLECTIONS,
};

export default firestoreService;