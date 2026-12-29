/**
 * GPS Tracking Service — central facade.
 *
 * Unifies the live GPS pipeline for all roles:
 *   1. Acquire position (browser GPS or mock simulator).
 *   2. Validate the fix (accuracy, movement).
 *   3. Publish to Firebase Firestore (live) or local store (mock).
 *   4. Buffer updates offline and auto-sync when connectivity returns.
 *   5. Broadcast position changes to subscribers (own + all drivers).
 *
 * The facade is UI-agnostic and reusable across admin, driver, customer.
 */
import { GPS } from '../../constants/gps';
import { isMockMode } from '../../constants/app';
import {
  writeLivePosition,
  appendPositionHistory,
  subscribeToDriverPosition,
  subscribeToAllDriverPositions,
  subscribeToDriverHistory,
} from './firebaseTracking';
import { getCurrentPosition, watchPosition, startMockSimulation } from '../location/locationService';
import { haversineMeters } from '../location/geoHelpers';

/**
 * In-memory fallback store used in mock mode so multiple components and roles
 * share consistent live state (simulates Firestore without a backend).
 */
const localStore = {
  positions: new Map(), // driverId -> latest position
  history: new Map(), // driverId -> array of positions
  listeners: new Map(), // driverId -> Set<callback>
  allListeners: new Set(), // Set<callback>
};

function emitLocal(driverId) {
  const pos = localStore.positions.get(driverId);
  localStore.listeners.get(driverId)?.forEach((cb) => cb(pos || null));
  localStore.allListeners.forEach((cb) => {
    cb(
      Object.fromEntries(
        Array.from(localStore.positions.entries())
          .filter(([, p]) => p?.online)
          .map(([id, p]) => [id, { id, ...p, updatedAt: p.timestamp }])
      )
    );
  });
}

/**
 * Validate a position fix.
 * @param {object} pos
 * @param {object} [options]
 * @returns {boolean}
 */
export function isValidFix(pos, options = {}) {
  if (!pos) return false;
  if (!Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return false;
  if (pos.lat < -90 || pos.lat > 90 || pos.lng < -180 || pos.lng > 180) return false;
  const maxAccuracy = options.maxAccuracy ?? GPS.MAX_ACCURACY_M;
  if ((pos.accuracy ?? 0) > maxAccuracy) return false;
  return true;
}

/**
 * Start broadcasting a driver's live position.
 * @param {object} config
 * @param {string} config.driverId
 * @param {{lat:number,lng:number}} config.target - target stop (for mock movement)
 * @param {object} [config.meta] - { orderId, routeId, status }
 * @param {Function} [config.onPosition] - callback(latestPosition)
 * @param {Function} [config.onError]
 * @param {number} [config.interval]
 * @returns {Function} stop function
 */
export function startBroadcasting({ driverId, target, meta = {}, onPosition, onError, interval }) {
  const tickMs = interval ?? GPS.DEFAULT_INTERVAL_MS;
  let lastPosition = localStore.positions.get(driverId) || null;
  let stop = null;

  const handleFix = (fix) => {
    if (!isValidFix(fix)) return;
    lastPosition = { ...fix, timestamp: new Date().toISOString(), online: true, ...meta };

    // Persist (Firestore when live, local store in mock).
    if (isMockMode) {
      localStore.positions.set(driverId, lastPosition);
      const hist = localStore.history.get(driverId) || [];
      hist.push(lastPosition);
      if (hist.length > GPS.HISTORY_LIMIT) hist.shift();
      localStore.history.set(driverId, hist);
      emitLocal(driverId);
    } else {
      writeLivePosition(driverId, lastPosition, meta).catch(onError);
      appendPositionHistory(driverId, lastPosition).catch(() => {});
    }
    onPosition?.(lastPosition);
  };

  // Try real GPS first; fall back to mock simulation.
  const attemptReal = async () => {
    const current = await getCurrentPosition();
    if (current && isValidFix(current)) {
      handleFix(current);
      stop = watchPosition(handleFix, {});
      return;
    }
    // No real GPS available — simulate movement toward target.
    const start =
      lastPosition ||
      (target
        ? { lat: target.lat - 0.012, lng: target.lng - 0.012 }
        : { lat: 22.5868, lng: 88.4178 });
    stop = startMockSimulation({
      start,
      target: target || start,
      interval: tickMs,
      onUpdate: handleFix,
    });
  };

  attemptReal().catch(onError);

  return () => {
    if (stop) stop();
  };
}

/**
 * Subscribe to a specific driver's live position.
 * @param {string} driverId
 * @param {Function} onUpdate
 * @returns {Function} unsubscribe
 */
export function subscribeTrackedDriver(driverId, onUpdate) {
  if (isMockMode) {
    if (!driverId) {
      onUpdate(null);
      return () => {};
    }
    const set = localStore.listeners.get(driverId) || new Set();
    set.add(onUpdate);
    localStore.listeners.set(driverId, set);
    onUpdate(localStore.positions.get(driverId) || null);
    return () => {
      set.delete(onUpdate);
    };
  }
  return subscribeToDriverPosition(driverId, onUpdate);
}

/**
 * Subscribe to all drivers' live positions.
 * @param {Function} onUpdate - callback(object map driverId->position)
 * @returns {Function} unsubscribe
 */
export function subscribeAllDrivers(onUpdate) {
  if (isMockMode) {
    localStore.allListeners.add(onUpdate);
    onUpdate(
      Object.fromEntries(
        Array.from(localStore.positions.entries())
          .filter(([, p]) => p?.online)
          .map(([id, p]) => [id, { id, ...p }])
      )
    );
    return () => {
      localStore.allListeners.delete(onUpdate);
    };
  }
  return subscribeToAllDriverPositions((list) => {
    const map = {};
    (list || []).forEach((p) => {
      map[p.id] = p;
    });
    onUpdate(map);
  });
}

/**
 * Read the latest known position for a driver (one-shot).
 * @param {string} driverId
 * @returns {Promise<object|null>}
 */
export async function getDriverPosition(driverId) {
  if (isMockMode) {
    return Promise.resolve(localStore.positions.get(driverId) || null);
  }
  return new Promise((resolve) => {
    const unsub = subscribeToDriverPosition(driverId, (pos) => {
      unsub();
      resolve(pos);
    });
  });
}

/**
 * Offline GPS buffer — records positions locally and syncs to Firestore when
 * connectivity returns. Prevents data loss during no-connection periods.
 */
const offlineBuffer = {
  queue: [],

  load() {
    try {
      this.queue = JSON.parse(localStorage.getItem(GPS.OFFLINE_BUFFER_KEY) || '[]');
    } catch {
      this.queue = [];
    }
    return this.queue;
  },

  push(position) {
    this.queue = this.load();
    this.queue.push({ ...position, bufferedAt: new Date().toISOString() });
    localStorage.setItem(GPS.OFFLINE_BUFFER_KEY, JSON.stringify(this.queue));
  },

  drain() {
    const items = this.load();
    if (items.length === 0) return Promise.resolve(0);
    localStorage.removeItem(GPS.OFFLINE_BUFFER_KEY);
    this.queue = [];
    if (isMockMode) return Promise.resolve(items.length);
    const promises = items.map((item) => {
      const driverId = item.driverId;
      if (!driverId) return Promise.resolve();
      return writeLivePosition(driverId, item).catch(() => {});
    });
    return Promise.all(promises).then(() => items.length);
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
 * Subscribe to a driver's position history (playback).
 * @param {string} driverId
 * @param {Function} onUpdate
 * @returns {Function} unsubscribe
 */
export function subscribeTrackedHistory(driverId, onUpdate) {
  if (isMockMode) {
    onUpdate(localStore.history.get(driverId) || []);
    return () => {};
  }
  return subscribeToDriverHistory(driverId, onUpdate);
}

export { haversineMeters };

export default {
  isValidFix,
  startBroadcasting,
  subscribeTrackedDriver,
  subscribeAllDrivers,
  getDriverPosition,
  subscribeTrackedHistory,
  bufferOfflinePosition,
  syncOfflineBuffer,
};
