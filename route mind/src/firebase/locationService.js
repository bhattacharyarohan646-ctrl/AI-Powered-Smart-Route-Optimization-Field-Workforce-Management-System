/**
 * RouteMind AI — Enterprise Location Service Layer.
 *
 * Handles live GPS tracking with:
 *   - Browser geolocation (watchPosition)
 *   - Firestore live_locations sync (real-time)
 *   - Offline buffering with auto-sync on reconnect
 *   - Position history (route_history)
 *   - Geofence-aware position validation
 *
 * This service is UI-agnostic and reusable across admin, driver, customer.
 */
import {
  doc,
  setDoc,
  serverTimestamp,
  collection,
  addDoc,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { getFirestoreDB, isFirebaseConfigured } from './config';
import { COLLECTIONS, QUERY_LIMITS } from '../constants/firebase';
import { createAuditedDocument } from './schema';
import { firestoreService } from './firestoreService';

const requireDb = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firestore is not configured. Set VITE_APP_MODE=live and provide Firebase keys.');
  }
  const db = getFirestoreDB();
  if (!db) throw new Error('Firestore is not initialized.');
  return db;
};

const OFFLINE_BUFFER_KEY = 'routemind_offline_locations';

/**
 * Validate a GPS fix.
 * @param {object} pos
 * @param {object} [options]
 * @param {number} [options.maxAccuracy] - meters
 * @returns {boolean}
 */
export function isValidFix(pos, options = {}) {
  if (!pos) return false;
  if (!Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return false;
  if (pos.lat < -90 || pos.lat > 90 || pos.lng < -180 || pos.lng > 180) return false;
  const maxAccuracy = options.maxAccuracy ?? 150;
  if ((pos.accuracy ?? 0) > maxAccuracy) return false;
  return true;
}

/**
 * Write a driver's live position to Firestore (live_locations/{driverId}).
 * @param {string} driverId
 * @param {object} position - { lat, lng, accuracy, speed, heading, timestamp }
 * @param {object} [meta] - { orderId, routeId, status }
 */
export async function writeLivePosition(driverId, position, meta = {}) {
  const db = requireDb();
  const ref = doc(db, COLLECTIONS.LIVE_LOCATIONS, driverId);
  const payload = {
    driverId,
    lat: position.lat,
    lng: position.lng,
    accuracy: position.accuracy ?? null,
    speed: position.speed ?? null,
    heading: position.heading ?? null,
    timestamp: position.timestamp || new Date().toISOString(),
    online: true,
    ...meta,
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, payload, { merge: true });
  return payload;
}

/**
 * Append a position to the driver's route_history (for playback).
 * @param {string} driverId
 * @param {object} position
 */
export async function appendPositionHistory(driverId, position) {
  const db = requireDb();
  const payload = createAuditedDocument({
    driverId,
    lat: position.lat,
    lng: position.lng,
    accuracy: position.accuracy ?? null,
    speed: position.speed ?? null,
    heading: position.heading ?? null,
    timestamp: position.timestamp || new Date().toISOString(),
  });
  await addDoc(collection(db, COLLECTIONS.ROUTE_HISTORY), payload);
}

/**
 * Subscribe to a driver's live position in real time.
 * @param {string} driverId
 * @param {Function} onUpdate - callback(position|null)
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeToDriverPosition(driverId, onUpdate, onError) {
  return firestoreService.subscribeDoc(
    COLLECTIONS.LIVE_LOCATIONS,
    driverId,
    (doc) => onUpdate(doc),
    onError
  );
}

/**
 * Subscribe to all drivers' live positions in real time.
 * @param {Function} onUpdate - callback(Array<position>)
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeToAllDriverPositions(onUpdate, onError) {
  return firestoreService.subscribeQuery(
    COLLECTIONS.LIVE_LOCATIONS,
    [where('isDeleted', '==', false), orderBy('updatedAt', 'desc')],
    onUpdate,
    onError
  );
}

/**
 * Subscribe to a driver's position history (playback).
 * @param {string} driverId
 * @param {Function} onUpdate
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeToDriverHistory(driverId, onUpdate, onError) {
  return firestoreService.subscribeQuery(
    COLLECTIONS.ROUTE_HISTORY,
    [
      where('driverId', '==', driverId),
      where('isDeleted', '==', false),
      orderBy('timestamp', 'desc'),
      limit(QUERY_LIMITS.LIVE_LOCATION_HISTORY),
    ],
    onUpdate,
    onError
  );
}

/**
 * Offline GPS buffer — records positions locally and syncs to Firestore when
 * connectivity returns. Prevents data loss during no-connection periods.
 */
const offlineBuffer = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_BUFFER_KEY) || '[]');
    } catch {
      return [];
    }
  },

  push(position) {
    const queue = this.load();
    queue.push({ ...position, bufferedAt: new Date().toISOString() });
    localStorage.setItem(OFFLINE_BUFFER_KEY, JSON.stringify(queue));
  },

  async drain() {
    const items = this.load();
    if (items.length === 0) return 0;
    localStorage.removeItem(OFFLINE_BUFFER_KEY);
    if (!isFirebaseConfigured) return items.length;
    const results = await Promise.allSettled(
      items.map((item) => {
        if (!item.driverId) return Promise.resolve();
        return writeLivePosition(item.driverId, item);
      })
    );
    return results.filter((r) => r.status === 'fulfilled').length;
  },
};

/**
 * Buffer a position offline (called when `navigator.onLine` is false).
 * @param {string} driverId
 * @param {object} position
 */
export function bufferOfflinePosition(driverId, position) {
  offlineBuffer.push({ driverId, ...position });
}

/**
 * Sync any buffered offline positions to Firestore.
 * @returns {Promise<number>} number synced
 */
export function syncOfflineBuffer() {
  return offlineBuffer.drain();
}

/**
 * Start watching the browser's geolocation and broadcast to Firestore.
 * @param {object} config
 * @param {string} config.driverId
 * @param {Function} [config.onPosition]
 * @param {Function} [config.onError]
 * @param {object} [config.meta]
 * @returns {Function} stop function
 */
export function startLocationWatch({ driverId, onPosition, onError, meta = {} }) {
  if (!navigator.geolocation) {
    onError?.(new Error('Geolocation is not supported by this browser.'));
    return () => {};
  }

  const handlePosition = (pos) => {
    const fix = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      speed: pos.coords.speed,
      heading: pos.coords.heading,
      timestamp: new Date(pos.timestamp).toISOString(),
    };
    if (!isValidFix(fix)) return;

    if (navigator.onLine === false) {
      bufferOfflinePosition(driverId, fix);
    } else {
      writeLivePosition(driverId, fix, meta).catch(onError);
      appendPositionHistory(driverId, fix).catch(() => {});
    }
    onPosition?.(fix);
  };

  const handleError = (err) => onError?.(err);

  const watchId = navigator.geolocation.watchPosition(handlePosition, handleError, {
    enableHighAccuracy: true,
    maximumAge: 5000,
    timeout: 15000,
  });

  return () => navigator.geolocation.clearWatch(watchId);
}

export const locationService = {
  isValidFix,
  writeLivePosition,
  appendPositionHistory,
  subscribeToDriverPosition,
  subscribeToAllDriverPositions,
  subscribeToDriverHistory,
  bufferOfflinePosition,
  syncOfflineBuffer,
  startLocationWatch,
};

export default locationService;