/**
 * Shared utilities for Stage A route optimization algorithms.
 */

export function nowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Compute total route distance in km for a permutation of indices [0..n-1].
 * @param {number[]} order
 * @param {number[][]} matrix
 * @param {boolean} [returnToDepot=true]
 * @returns {number}
 */
export function computeRouteDistance(order, matrix, returnToDepot = true) {
  if (!Array.isArray(order) || order.length <= 1) return 0;
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += matrix[order[i]][order[i + 1]];
  }
  if (returnToDepot) {
    total += matrix[order[order.length - 1]][order[0]];
  }
  return Number(total.toFixed(4));
}

/**
 * Deterministic Mulberry32 PRNG when a numeric seed is provided; falls back to Math.random.
 * @param {number|null|undefined} seed
 * @returns {() => number}
 */
export function createSeededRng(seed) {
  if (seed === undefined || seed === null || !Number.isFinite(Number(seed))) {
    return () => Math.random();
  }
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Extract and validate { lat, lng } from a stop or coordinate object.
 * @param {object} point
 * @returns {{lat: number, lng: number}|null}
 */
export function extractValidCoord(point) {
  if (!point || typeof point !== 'object') return null;
  const src = point.location && typeof point.location === 'object' ? point.location : point;
  const lat = Number(src.lat);
  const lng = Number(src.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

/**
 * Validate an array of stops/points and return normalized { lat, lng } coordinates.
 * Throws an Error with details if any point has invalid coordinates.
 * @param {Array<object>} points
 * @returns {Array<{lat: number, lng: number}>}
 */
export function validateCoordinatePoints(points) {
  if (!Array.isArray(points)) {
    throw new Error('Stops must be provided as an array.');
  }
  return points.map((p, idx) => {
    const coord = extractValidCoord(p);
    if (!coord) {
      const label = p?.name || p?.id || `index ${idx}`;
      throw new Error(`Invalid or missing coordinates at stop "${label}".`);
    }
    return coord;
  });
}
