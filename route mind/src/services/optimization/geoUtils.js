/**
 * Geo utilities for the optimization engine.
 * Pure functions for coordinate math — no UI/logic coupling.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Validate that an object has a usable lat/lng location.
 * @param {object} point
 * @returns {boolean}
 */
export function hasLocation(point) {
  if (!point) return false;
  if (
    typeof point.location === 'object' &&
    point.location !== null &&
    Number.isFinite(point.location.lat) &&
    Number.isFinite(point.location.lng)
  ) {
    return true;
  }
  return Number.isFinite(point.lat) && Number.isFinite(point.lng);
}

/**
 * Validate a full set of stops have coordinates.
 * @param {Array} stops
 * @returns {{valid: boolean, missing: Array}}
 */
export function validateStops(stops) {
  const missing = (stops || []).filter((s) => !hasLocation(s));
  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Convert degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Haversine great-circle distance between two coordinates in km.
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @returns {number} distance in km
 */
export function haversineDistance(a, b) {
  if (!a || !b) return Infinity;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Approximate road distance from straight-line (haversine) distance.
 * @param {number} straightKm
 * @param {number} roadFactor
 * @returns {number}
 */
export function roadDistance(straightKm, roadFactor = 1.25) {
  return straightKm * roadFactor;
}

/**
 * Estimate driving duration in seconds from distance and average speed.
 * @param {number} distanceKm
 * @param {number} avgSpeedKmh
 * @param {number} trafficMultiplier
 * @returns {number} seconds
 */
export function estimateDuration(
  distanceKm,
  avgSpeedKmh = 32,
  trafficMultiplier = 1.12
) {
  if (distanceKm === Infinity) return Infinity;
  const baseSeconds = (distanceKm / avgSpeedKmh) * 3600;
  return baseSeconds * trafficMultiplier;
}

/**
 * Compute bearing (initial compass direction) from a to b in degrees (0-360).
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @returns {number}
 */
export function bearing(a, b) {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Convert radians to degrees.
 * @param {number} rad
 * @returns {number}
 */
export function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Normalize a stop to a compact coordinate reference used by the solver.
 * Falls back to a synthetic location derived from a hash if missing.
 * @param {object} stop
 * @param {number} index
 * @returns {{lat:number,lng:number}}
 */
export function resolveLocation(stop, index = 0) {
  if (hasLocation(stop)) return stop.location;
  // Deterministic pseudo-location so the engine never crashes on missing coords.
  const seed = (index + 1) * 0.01;
  return {
    lat: 30.25 + seed,
    lng: -97.75 + (seed * 0.7),
  };
}

/**
 * Extract a clean coordinate array from stops.
 * @param {Array} stops
 * @returns {Array<{lat:number,lng:number}>}
 */
export function extractCoordinates(stops) {
  return (stops || []).map((s, i) => resolveLocation(s, i));
}

/**
 * Compute a total straight-line path length for a given order of coordinates.
 * @param {Array<{lat:number,lng:number}>} coords
 * @param {Array<number>} order - array of indices into coords
 * @returns {number} km
 */
export function pathLength(coords, order) {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += haversineDistance(coords[order[i]], coords[order[i + 1]]);
  }
  return total;
}
