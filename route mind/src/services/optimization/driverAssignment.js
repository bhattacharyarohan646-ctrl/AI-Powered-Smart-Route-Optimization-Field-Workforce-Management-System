/**
 * Smart Driver Assignment Engine.
 *
 * Before optimizing the route, the AI picks the best driver. The nearest
 * available driver is NOT always the best choice. This engine scores each
 * candidate driver across multiple weighted factors:
 *
 *   - Driver current GPS proximity to warehouse/stops
 *   - Driver availability
 *   - Current workload (assigned tasks)
 *   - Vehicle type & capacity
 *   - Working hours remaining
 *   - Driver rating
 *   - Current assigned tasks
 *   - Estimated finish time
 *
 * The highest-scoring driver is selected, with a transparent rationale.
 */

import { DRIVER_ASSIGNMENT_WEIGHTS } from '../../constants/optimization';
import { haversineDistance, hasLocation } from './geoUtils';

// Status reference imported from constants/status.
import { STATUS as APP_STATUS } from '../../constants/status';

// Availability weight multiplier by status.
const AVAILABILITY_WEIGHT = {
  [APP_STATUS.AVAILABLE]: 1.0,
  [APP_STATUS.ON_TRIP]: 0.4,
  [APP_STATUS.OFFLINE]: 0,
  [APP_STATUS.IN_PROGRESS]: 0.4,
};

/**
 * Extract warehouse location with fallback.
 */
function getWarehouseLocation(warehouse) {
  return warehouse?.location || { lat: 30.2502, lng: -97.7502 };
}

/**
 * Normalize each factor to a 0..1 score.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function normalize(value, min, max) {
  if (max - min === 0) return 1;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * Score a single driver against the route workload.
 * @param {object} driver
 * @param {object} context - { warehouse, stops, totalWorkload }
 * @param {object} ranges - min/max across all drivers for normalization
 * @returns {object} { score, factors }
 */
function scoreDriver(driver, context, ranges) {
  const warehouseLoc = getWarehouseLocation(context.warehouse);

  // 1. Distance from warehouse (lower is better).
  let distanceScore = 0.5;
  if (hasLocation(driver)) {
    const dist = haversineDistance(driver.location, warehouseLoc);
    distanceScore = normalize(
      ranges.maxDistance - dist,
      ranges.minDistance,
      ranges.maxDistance
    );
  }

  // 2. Availability.
  const availabilityWeight = AVAILABILITY_WEIGHT[driver.status ?? APP_STATUS.OFFLINE] ?? 0;
  const availabilityScore = availabilityWeight;

  // 3. Workload (number of current assigned tasks, lower is better).
  const tasks = driver.currentTasks ?? driver.assignedTasks ?? [];
  const workloadCount = Array.isArray(tasks) ? tasks.length : Number(tasks) || 0;
  const workloadScore = normalize(
    ranges.maxWorkload - workloadCount,
    ranges.minWorkload,
    ranges.maxWorkload
  );

  // 4. Capacity utilization (vehicle capacity vs required workload).
  const capacity = driver.vehicleCapacity ?? 100;
  const required = context.totalWorkload ?? 1;
  const capacityScore = capacity >= required ? 1 : capacity / Math.max(1, required);

  // 5. Vehicle type availability (has vehicle).
  const vehicleScore = driver.vehicle ? 1 : 0.3;

  // 6. Working hours remaining (normalize 0..maxHours).
  const maxHours = ranges.maxHours || 8;
  const hoursLeft = driver.workingHoursLeft ?? 8;
  const hoursScore = normalize(hoursLeft, 0, maxHours);

  // 7. Rating (0..5).
  const ratingScore = normalize(driver.rating ?? 0, 0, 5);

  // 8. Estimated finish time (earlier finish is better).
  const finishMinutes = driver.estimatedFinishMinutes ?? 480;
  const finishScore = normalize(
    ranges.maxFinish - finishMinutes,
    ranges.minFinish,
    ranges.maxFinish
  );

  const weights = DRIVER_ASSIGNMENT_WEIGHTS;
  const totalWeight =
    weights.DISTANCE_TO_WAREHOUSE +
    weights.AVAILABILITY +
    weights.WORKLOAD +
    weights.CAPACITY +
    weights.VEHICLE_TYPE +
    weights.WORKING_HOURS +
    weights.RATING +
    weights.CURRENT_TASKS +
    weights.ESTIMATED_FINISH;

  const rawScore =
    weights.DISTANCE_TO_WAREHOUSE * distanceScore +
    weights.AVAILABILITY * availabilityScore +
    weights.WORKLOAD * workloadScore +
    weights.CAPACITY * capacityScore +
    weights.VEHICLE_TYPE * vehicleScore +
    weights.WORKING_HOURS * hoursScore +
    weights.RATING * ratingScore +
    weights.CURRENT_TASKS * workloadScore +
    weights.ESTIMATED_FINISH * finishScore;

  const score = rawScore / totalWeight;

  return {
    score,
    factors: {
      distanceScore,
      availabilityScore,
      workloadScore,
      capacityScore,
      vehicleScore,
      hoursScore,
      ratingScore,
      finishScore,
    },
  };
}

/**
 * Compute normalization ranges across drivers.
 * @param {Array<object>} drivers
 * @param {object} context
 * @returns {object}
 */
function computeRanges(drivers, context) {
  const warehouseLoc = getWarehouseLocation(context.warehouse);
  const distances = drivers.map((d) =>
    hasLocation(d) ? haversineDistance(d.location, warehouseLoc) : Infinity
  );
  const validDistances = distances.filter((d) => Number.isFinite(d));
  const workloads = drivers.map((d) => {
    const tasks = d.currentTasks ?? d.assignedTasks ?? [];
    return Array.isArray(tasks) ? tasks.length : Number(tasks) || 0;
  });
  const finishes = drivers.map((d) => d.estimatedFinishMinutes ?? 480);

  return {
    minDistance: validDistances.length ? Math.min(...validDistances) : 0,
    maxDistance: validDistances.length ? Math.max(...validDistances) : 1,
    minWorkload: workloads.length ? Math.min(...workloads) : 0,
    maxWorkload: workloads.length ? Math.max(...workloads) : 1,
    minFinish: finishes.length ? Math.min(...finishes) : 0,
    maxFinish: finishes.length ? Math.max(...finishes) : 1,
    maxHours: Math.max(...drivers.map((d) => d.workingHoursLeft ?? 8), 8),
  };
}

/**
 * Select the best driver for a route.
 * @param {Array<object>} drivers
 * @param {object} context - { warehouse, stops, totalWorkload }
 * @param {object} [options]
 * @returns {object} { driver, score, factors, rationale }
 */
export function selectBestDriver(drivers = [], context = {}, options = {}) {
  if (!drivers.length) {
    return { driver: null, score: 0, factors: {}, rationale: 'No drivers available' };
  }

  const ranges = computeRanges(drivers, context);
  const scored = drivers.map((d) => ({
    driver: d,
    ...scoreDriver(d, context, ranges),
  }));

  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];
  const rationale = buildRationale(best, scored.length);

  if (options.includeRanking) {
    return {
      driver: best.driver,
      score: best.score,
      factors: best.factors,
      rationale,
      ranking: scored.map((s) => ({ driver: s.driver, score: s.score })),
    };
  }

  return {
    driver: best.driver,
    score: best.score,
    factors: best.factors,
    rationale,
  };
}

/**
 * Build a human-readable rationale for the driver selection.
 * @param {object} best - top scored candidate
 * @param {number} total - number of candidates
 * @returns {string}
 */
function buildRationale(best, total) {
  if (!best?.driver) return 'No driver available.';
  const { driver, score } = best;
  const parts = [];
  if (driver.status === APP_STATUS.AVAILABLE) parts.push('available');
  if (driver.rating && driver.rating >= 4.5) parts.push(`high rating ${driver.rating}`);
  if (driver.vehicle) parts.push(`fitted for ${driver.vehicle}`);
  const detail = parts.length ? ` (${parts.join(', ')})` : '';
  return `Selected ${driver.name}${detail} with a weighted score of ${score.toFixed(
    2
  )} out of ${total} candidates.`;
}
