/**
 * Route deviation detection.
 *
 * Computes the minimum distance from a driver's current position to the
 * assigned route polyline. If the distance exceeds a threshold, the driver is
 * considered "off route" and a deviation alert is emitted.
 */
import { DEVIATION } from '../../constants/gps';
import { haversineMeters } from '../location/geoHelpers';

/**
 * Distance from a point to a line segment (in meters) on the sphere.
 * Uses a geographic approximation over the segment's bounding box.
 * @param {{lat:number,lng:number}} p
 * @param {{lat:number,lng:number}} a
 * @param {{lat:number,lng:number}} b
 * @returns {number} meters
 */
function pointToSegmentMeters(p, a, b) {
  // Project along lat only (sufficient for small segments).
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;
  if (Math.abs(dLat) < 1e-9 && Math.abs(dLng) < 1e-9) {
    return haversineMeters(p, a);
  }
  // Parameter t of the projection of p onto segment ab.
  const t = Math.max(
    0,
    Math.min(1, ((p.lat - a.lat) * dLat + (p.lng - a.lng) * dLng) / (dLat * dLat + dLng * dLng))
  );
  const proj = { lat: a.lat + t * dLat, lng: a.lng + t * dLng };
  return haversineMeters(p, proj);
}

/**
 * Compute the minimum distance (km) from a point to a route polyline.
 * @param {{lat:number,lng:number}} point
 * @param {Array<{lat:number,lng:number}>} route
 * @returns {number} km (Infinity if no route)
 */
export function distanceToRoute(point, route = []) {
  if (!point || !Array.isArray(route) || route.length === 0) return Infinity;
  if (route.length === 1) return haversineMeters(point, route[0]) / 1000;

  let min = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const d = pointToSegmentMeters(point, route[i], route[i + 1]);
    if (d < min) min = d;
  }
  return min / 1000;
}

/**
 * Evaluate whether the driver has deviated from the assigned route.
 * @param {{lat:number,lng:number}} position
 * @param {Array<{lat:number,lng:number}>} route
 * @param {object} [options]
 * @param {number} [options.thresholdKm]
 * @returns {object} { deviated, deviationKm, thresholdKm }
 */
export function detectDeviation(position, route, options = {}) {
  const threshold = options.thresholdKm ?? DEVIATION.THRESHOLD_KM;
  const deviationKm = distanceToRoute(position, route);
  return {
    deviated: deviationKm >= threshold,
    deviationKm,
    thresholdKm: threshold,
  };
}

/**
 * Create a session helper that re-checks deviation periodically.
 * @param {Array<{lat:number,lng:number}>} route
 * @param {Function} onTrigger - called when deviation crosses threshold
 * @param {object} [options]
 * @returns {object} { updatePosition, reset }
 */
export function createDeviationMonitor(route, onTrigger, options = {}) {
  let deviated = false;
  return {
    updatePosition(position) {
      if (!position?.lat || !position?.lng) return;
      const result = detectDeviation(position, route, options);
      if (result.deviated && !deviated) {
        deviated = true;
        onTrigger?.(result);
      } else if (!result.deviated) {
        deviated = false;
      }
      return result;
    },
    reset() {
      deviated = false;
    },
  };
}

export default distanceToRoute;
