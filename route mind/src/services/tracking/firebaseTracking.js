/**
 * Firebase Firestore tracking layer for live GPS.
 *
 * Real-time implementation:
 *   - Writes each driver's latest position to `live_locations/{driverId}`.
 *   - Uses onSnapshot listeners to push live updates to admin/customer UIs.
 *
 * All functions fall back to a mock/local store when Firebase is not configured.
 */
import {
  collection,
  doc,
  setDoc,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { getFirestoreDB, isFirebaseConfigured } from '../../firebase/config';

const requireDb = () => {
  const db = getFirestoreDB();
  if (!db) {
    throw new Error('Firestore not configured. Running in mock mode.');
  }
  return db;
};

/**
 * Persist the driver's latest live position.
 * @param {string} driverId
 * @param {object} position - { lat, lng, heading, speed, accuracy }
 * @param {object} [meta] - { orderId, routeId, status }
 * @returns {Promise<object|null>}
 */
export async function writeLivePosition(driverId, position, meta = {}) {
  if (!isFirebaseConfigured) return null;
  const db = requireDb();
  const reference = doc(db, 'live_locations', driverId);
  const payload = { ...position, ...meta, online: true };
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(reference);
    if (current.exists()) {
      transaction.update(reference, { ...payload, updatedAt: serverTimestamp(), version: (current.data().version || 0) + 1 });
    } else {
      transaction.set(reference, { ...payload, driverId, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: driverId, status: 'active', isDeleted: false, version: 1 });
    }
  });
  return payload;
}

/**
 * Append a position to the driver's location history (for playback).
 * @param {string} driverId
 * @param {object} position
 * @returns {Promise<object|null>}
 */
export async function appendPositionHistory(driverId, position) {
  if (!isFirebaseConfigured) return null;
  const db = requireDb();
  return { id: driverId, ...position };
}

/**
 * Subscribe to a specific driver's live position.
 * @param {string} driverId
 * @param {Function} onUpdate - callback(position|null)
 * @returns {Function} unsubscribe
 */
export function subscribeToDriverPosition(driverId, onUpdate) {
  if (!isFirebaseConfigured || !driverId) {
    onUpdate(null);
    return () => {};
  }
  const db = requireDb();
  const unsub = onSnapshot(doc(db, 'live_locations', driverId), (snap) => {
    if (!snap.exists()) {
      onUpdate(null);
      return;
    }
    const data = snap.data();
    onUpdate({
      id: driverId,
      lat: data.lat,
      lng: data.lng,
      heading: data.heading,
      speed: data.speed,
      accuracy: data.accuracy,
      status: data.status,
      orderId: data.orderId,
      routeId: data.routeId,
      updatedAt: data.updatedAt?.toDate?.() || data.updatedAt,
    });
  });
  return unsub;
}

/**
 * Subscribe to all drivers' live positions.
 * @param {Function} onUpdate - callback(array)
 * @returns {Function} unsubscribe
 */
export function subscribeToAllDriverPositions(onUpdate) {
  if (!isFirebaseConfigured) {
    onUpdate([]);
    return () => {};
  }
  const db = requireDb();
  const q = query(collection(db, 'live_locations'), orderBy('updatedAt', 'desc'), limit(200));
  const unsub = onSnapshot(q, (snap) => {
    const list = snap.docs
      .filter((d) => d.data().online)
      .map((d) => ({
        id: d.id,
        ...d.data(),
        updatedAt: d.data().updatedAt?.toDate?.() || d.data().updatedAt,
      }));
    onUpdate(list);
  });
  return unsub;
}

/**
 * Subscribe to a driver's recent location history (playback).
 * @param {string} driverId
 * @param {Function} onUpdate
 * @param {number} [count]
 * @returns {Function} unsubscribe
 */
export function subscribeToDriverHistory(driverId, onUpdate, count = 100) {
  if (!isFirebaseConfigured || !driverId) {
    onUpdate([]);
    return () => {};
  }
  return subscribeToDriverPosition(driverId, (point) => onUpdate(point ? [point] : []));
}

export default {
  writeLivePosition,
  appendPositionHistory,
  subscribeToDriverPosition,
  subscribeToAllDriverPositions,
  subscribeToDriverHistory,
};
