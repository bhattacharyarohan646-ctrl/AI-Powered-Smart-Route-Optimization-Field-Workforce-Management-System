/**
 * Geo helpers for live location simulation and movement.
 * Pure functions — no UI/logic coupling.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Convert degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Haversine distance in meters between two coordinates.
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @returns {number} meters
 */
export function haversineMeters(a, b) {
  if (!a || !b) return Infinity;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * 1000 * Math.asin(Math.sqrt(h));
}

/**
 * Compute the initial bearing (compass heading) from a to b in degrees.
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @returns {number} 0-360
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
 * Move a coordinate a fraction of the way toward a target.
 * @param {{lat:number,lng:number}} from
 * @param {{lat:number,lng:number}} to
 * @param {number} fraction - 0..1
 * @returns {{lat:number,lng:number}}
 */
export function interpolate(from, to, fraction) {
  if (!from || !to) return from;
  const f = Math.max(0, Math.min(1, fraction));
  return {
    lat: from.lat + (to.lat - from.lat) * f,
    lng: from.lng + (to.lng - from.lng) * f,
  };
}

/**
 * Estimate speed (km/h) from two positions and elapsed seconds.
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @param {number} seconds
 * @returns {number} km/h
 */
export function estimateSpeedMps(a, b, seconds) {
  if (!seconds || seconds <= 0) return 0;
  const meters = haversineMeters(a, b);
  return (meters / seconds) * 3.6;
}

/**
 * Create a realistic mock position update that eases toward the target.
 * @param {{lat:number,lng:number}} current
 * @param {{lat:number,lng:number}} target
 * @param {object} [options]
 * @param {number} [options.step] - movement fraction per tick
 * @param {number} [options.headingSmoothing] - 0..1 blend for heading
 * @returns {object} { location, heading, speed, accuracy }
 */
export function simulateMovement(current, target, options = {}) {
  const step = options.step ?? 0.025;
  if (!current) {
    return {
      location: target || current,
      heading: 0,
      speed: 0,
      accuracy: 12,
    };
  }
  const next = interpolate(current, target, step);
  const hdg = bearing(current, target);
  const dist = haversineMeters(current, next);
  // Smooth small jitter for realism.
  const jitter = (Math.sin(Date.now() / 500) * 0.00004 + Math.cos(Date.now() / 700) * 0.00003);
  return {
    location: { lat: next.lat + jitter, lng: next.lng + jitter },
    heading: hdg,
    speed: dist > 0 ? Math.min(80, 12 + dist * 0.4) : 0,
    accuracy: 8 + Math.round(Math.random() * 6),
  };
}

export default haversineMeters;
