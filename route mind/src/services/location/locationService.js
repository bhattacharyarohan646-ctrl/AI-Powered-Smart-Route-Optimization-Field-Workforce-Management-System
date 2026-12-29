/**
 * Location Service.
 *
 * Wraps the browser Geolocation API. In mock mode (no real GPS / in dev),
 * generates a realistic simulated position that eases toward a target stop.
 * Exposes start/stop watching and a one-shot getCurrentPosition.
 */
import { GPS } from '../../constants/gps';
import { simulateMovement, haversineMeters } from './geoHelpers';

/**
 * Whether the browser supports the Geolocation API.
 * @returns {boolean}
 */
export function isGeolocationSupported() {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

/**
 * Get the device's current position (one-shot).
 * @returns {Promise<{lat:number,lng:number,heading:number,speed:number,accuracy:number}|null>}
 */
export function getCurrentPosition() {
  return new Promise((resolve) => {
    if (!isGeolocationSupported()) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: pos.coords.heading || 0,
          speed: pos.coords.speed || 0,
          accuracy: pos.coords.accuracy || 0,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 1000 }
    );
  });
}

/**
 * Start watching the device position.
 * @param {Function} onUpdate - callback(position)
 * @param {object} [options]
 * @param {number} [options.maxAccuracy] - reject fixes worse than this (m)
 * @param {number} [options.minMovement] - min movement (m) to emit an update
 * @returns {Function} stop function
 */
export function watchPosition(onUpdate, options = {}) {
  const maxAccuracy = options.maxAccuracy ?? GPS.MAX_ACCURACY_M;
  const minMovement = options.minMovement ?? GPS.MIN_MOVEMENT_M;

  if (!isGeolocationSupported()) {
    return () => {};
  }

  let last = null;
  const id = navigator.geolocation.watchPosition(
    (pos) => {
      const coords = pos.coords;
      if (coords.accuracy > maxAccuracy) return;
      const position = {
        lat: coords.latitude,
        lng: coords.longitude,
        heading: coords.heading || 0,
        speed: coords.speed || 0,
        accuracy: coords.accuracy,
      };
      if (last && haversineMeters(last, position) < minMovement) return;
      last = position;
      onUpdate(position);
    },
    () => {},
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 2000 }
  );

  return () => navigator.geolocation.clearWatch(id);
}

/**
 * Mock position simulator — eases the driver toward a target stop.
 * Used when the browser has no GPS or in mock mode.
 * @param {object} config
 * @param {{lat:number,lng:number}} config.start
 * @param {{lat:number,lng:number}} config.target
 * @param {Function} config.onUpdate
 * @param {number} [config.interval]
 * @param {number} [config.step]
 * @returns {Function} stop function
 */
export function startMockSimulation({ start, target, onUpdate, interval, step }) {
  let current =
    start ||
    (target
      ? { lat: target.lat - 0.012, lng: target.lng - 0.012 }
      : { lat: 22.5868, lng: 88.4178 });
  const tickMs = interval ?? GPS.DEFAULT_INTERVAL_MS;
  const stepFrac = step ?? GPS.MOCK_STEP;

  const emit = () => {
    const update = simulateMovement(current, target, { step: stepFrac });
    current = update.location;
    onUpdate?.({
      ...update,
      timestamp: new Date().toISOString(),
    });
  };

  emit();
  const intervalId = setInterval(emit, tickMs);
  return () => clearInterval(intervalId);
}

export default {
  isGeolocationSupported,
  getCurrentPosition,
  watchPosition,
  startMockSimulation,
};
