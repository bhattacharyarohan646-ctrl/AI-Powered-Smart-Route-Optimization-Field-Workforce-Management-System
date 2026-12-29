/**
 * Distance Matrix builder.
 * Generates a complete distance/time matrix for all stops + warehouse.
 *
 * Strategy:
 *  1. If a Google Maps API key is configured, use the Distance Matrix service
 *     for traffic-aware driving distances/durations.
 *  2. Otherwise fall back to haversine straight-line distance multiplied by a
 *     road factor, with an estimated traffic-aware duration.
 *
 * The matrix is stored so it can be reused by the TSP solver and persisted
 * for optimization history.
 */

import { haversineDistance, roadDistance, estimateDuration, resolveLocation } from './geoUtils';
import { TRAVEL } from '../../constants/optimization';
import { getGoogleDistanceMatrix } from '../googleAPIs';

/**
 * Build a distance+time matrix for locations.
 * @param {Array<object>} points - stops (each with `location`)
 * @param {object} warehouse - depot with `location`
 * @param {object} [options]
 * @param {boolean} [options.useGoogle] - force/google usage
 * @returns {Promise<{distances:number[][], durations:number[][], points:Array, source:string}>}
 */
export async function buildDistanceMatrix(points, warehouse, options = {}) {
  const all = [warehouse, ...points];
  const coords = all.map((p, i) => resolveLocation(p, i));

  // Try Google Maps Distance Matrix first (traffic-aware).
  const google = await getGoogleDistanceMatrix(coords, options);
  if (google) {
    return {
      distances: google.distances,
      durations: google.durations,
      points: all,
      source: 'google_maps',
    };
  }

  // Fallback: haversine + road factor.
  const n = coords.length;
  const distances = Array.from({ length: n }, () => Array(n).fill(0));
  const durations = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const straight = haversineDistance(coords[i], coords[j]);
      const dist = roadDistance(straight, TRAVEL.ROAD_FACTOR);
      const dur = estimateDuration(
        dist,
        TRAVEL.AVG_SPEED_KMH,
        TRAVEL.TRAFFIC_MULTIPLIER
      );
      distances[i][j] = dist;
      durations[i][j] = dur;
    }
  }

  return {
    distances,
    durations,
    points: all,
    source: 'haversine',
  };
}

/**
 * Build a matrix synchronously (favoured for the mock/offline environment).
 * @param {Array<object>} points
 * @param {object} warehouse
 * @returns {{distances:number[][], durations:number[][], points:Array, source:string}}
 */
export function buildDistanceMatrixSync(points, warehouse) {
  const all = [warehouse, ...points];
  const coords = all.map((p, i) => resolveLocation(p, i));
  const n = coords.length;
  const distances = Array.from({ length: n }, () => Array(n).fill(0));
  const durations = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const straight = haversineDistance(coords[i], coords[j]);
      const dist = roadDistance(straight, TRAVEL.ROAD_FACTOR);
      const dur = estimateDuration(
        dist,
        TRAVEL.AVG_SPEED_KMH,
        TRAVEL.TRAFFIC_MULTIPLIER
      );
      distances[i][j] = dist;
      durations[i][j] = dur;
    }
  }

  return {
    distances,
    durations,
    points: all,
    source: 'haversine',
  };
}
