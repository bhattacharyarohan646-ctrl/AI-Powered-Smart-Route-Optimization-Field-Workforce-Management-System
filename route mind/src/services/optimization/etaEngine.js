/**
 * ETA Engine.
 *
 * Automatically calculates per-stop and route-level arrival estimates:
 *   - Estimated Arrival Time per stop
 *   - Remaining Time
 *   - Remaining Distance
 *   - Total Distance
 *   - Total Duration
 *   - Completed Stops
 *   - Pending Stops
 *
 * ETA is computed cumulatively along the optimized route order using the
 * duration matrix (traffic-aware when Google data is available).
 */

import { TRAVEL } from '../../constants/optimization';
import { haversineDistance, roadDistance, estimateDuration } from './geoUtils';

/**
 * Compute ETA for every stop in a route.
 * @param {Array<number>} order - tour order including depot (0) at both ends
 * @param {number[][]} durations - duration matrix (seconds)
 * @param {number[][]} distances - distance matrix (km)
 * @param {Array<object>} points - points array (points[order[i]])
 * @param {object} [options]
 * @param {Date|number} [options.startTime] - departure time
 * @param {number} [options.completedCount] - number of stops already completed
 * @param {number} [options.serviceTime] - seconds per stop
 * @returns {object}
 */
export function computeETA(
  order,
  durations,
  distances,
  points,
  options = {}
) {
  const startTime = options.startTime ? new Date(options.startTime) : new Date();
  const serviceTime = options.serviceTime ?? TRAVEL.SERVICE_TIME_S;
  const completedCount = options.completedCount ?? 0;

  const stops = [];
  let cumulativeSeconds = 0;
  let cumulativeDistance = 0;
  let totalTime = 0;
  let totalDistance = 0;

  // Compute totals over the full tour.
  for (let i = 0; i < order.length - 1; i++) {
    totalTime += durations[order[i]][order[i + 1]];
    totalDistance += distances[order[i]][order[i + 1]];
  }
  // Add service time for each visited stop (exclude depot start index 0 in middle).
  const visitIndices = order.slice(1, -1);
  totalTime += visitIndices.length * serviceTime;

  for (let i = 0; i < order.length; i++) {
    const idx = order[i];
    const point = points[idx];

    if (i === 0) {
      // Depot start.
      stops.push({
        index: i,
        pointId: point?.id || 'depot',
        name: point?.name || 'Warehouse',
        role: 'start',
        arrivalTime: new Date(startTime.getTime() + cumulativeSeconds * 1000),
        cumulativeSeconds: 0,
        cumulativeDistance: 0,
        legDistance: 0,
        legTime: 0,
      });
      continue;
    }

    // Travel from previous node to this one.
    const prevIdx = order[i - 1];
    const legTime = durations[prevIdx][idx];
    const legDistance = distances[prevIdx][idx];

    cumulativeSeconds += legTime;
    cumulativeDistance += legDistance;

    const arrival = new Date(startTime.getTime() + cumulativeSeconds * 1000);

    stops.push({
      index: i,
      pointId: point?.id,
      name: point?.name || point?.customer || `Stop ${i}`,
      role: i === order.length - 1 ? 'end' : 'stop',
      arrivalTime: arrival,
      cumulativeSeconds,
      cumulativeDistance,
      legDistance,
      legTime,
      serviceTime,
    });

    // Add service time after arrival (except final return to depot).
    if (i < order.length - 1) {
      cumulativeSeconds += serviceTime;
    }
  }

  const completedStops = Math.min(completedCount, visitIndices.length);
  const pendingCount = visitIndices.length - completedStops;

  // Remaining metrics from the current position.
  let remainingTime = 0;
  let remainingDistance = 0;
  const currentStopIndex = Math.min(completedStops, visitIndices.length);

  // Compute remaining from first pending stop to end.
  for (let i = currentStopIndex + 1; i < order.length; i++) {
    const prevIdx = order[Math.max(1, i - 1)];
    remainingTime += durations[prevIdx][order[i]];
    remainingDistance += distances[prevIdx][order[i]];
  }

  return {
    stops,
    totalTime,
    totalDistance,
    completedStops,
    pendingStops: pendingCount,
    remainingTime,
    remainingDistance,
    startTime,
    estimatedFinishTime: new Date(startTime.getTime() + totalTime * 1000),
  };
}

/**
 * Compute ETA for a single next stop given current position.
 * @param {object} currentLocation
 * @param {object} targetLocation
 * @param {object} [options]
 * @returns {object} { etaDate, minutes, distanceKm }
 */
export function computeNextStopETA(currentLocation, targetLocation, options = {}) {
  // Use haversine + road factor for a single-leg estimate.
  const straight = haversineDistance(currentLocation, targetLocation);
  const distance = roadDistance(straight, TRAVEL.ROAD_FACTOR);
  const durationSeconds = estimateDuration(
    distance,
    TRAVEL.AVG_SPEED_KMH,
    TRAVEL.TRAFFIC_MULTIPLIER
  );
  const minutes = durationSeconds / 60;
  const etaDate = new Date(Date.now() + durationSeconds * 1000);
  return { etaDate, minutes, distanceKm: distance, durationSeconds };
}
