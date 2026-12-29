/**
 * RouteMind AI Optimization Engine — entry point / orchestrator facade.
 *
 * This is the heart of the system. It exposes a single, clean interface that
 * composes all engine modules into a full AI route optimization pipeline:
 *
 *   Steps:
 *     1. Validate & normalize stops
 *     2. Smart driver selection (AI decision engine)
 *     3. Build the distance matrix (Google API or haversine fallback)
 *     4. Run TSP optimization (with priority influence)
 *     5. Compute ETA for every stop
 *     6. Compute analytics (distance/fuel/time saved)
 *     7. Persist optimization history
 *
 * The facade is intentionally UI-agnostic and reusable anywhere.
 */

import { DEFAULT_WAREHOUSE, OPTIMIZATION_MODES } from '../../constants/optimization';
import { buildDistanceMatrixSync } from './distanceMatrix';
import { solveTsp } from './tspSolver';
import { getWeightsForMode } from './objectiveFunction';
import { selectBestDriver } from './driverAssignment';
import { computeETA, computeNextStopETA } from './etaEngine';
import { computeAnalytics } from './analyticsEngine';
import { recordOptimization } from './optimizationHistory';
import { validateStops, hasLocation } from './geoUtils';
import { getStopPriority } from './priorityEngine';

/**
 * Normalize input stops to include required fields for the solver.
 * @param {Array<object>} stops
 * @returns {Array<object>}
 */
function normalizeStops(stops) {
  return (stops || []).map((s, i) => {
    const loc =
      s.location && Number.isFinite(s.location.lat) && Number.isFinite(s.location.lng)
        ? s.location
        : Number.isFinite(s.lat) && Number.isFinite(s.lng)
        ? { lat: s.lat, lng: s.lng }
        : null;

    return {
      id: s.id || `stop_${i}`,
      name: s.name || s.customer || `Stop ${i + 1}`,
      customer: s.customer || s.name || `Customer ${i + 1}`,
      address: s.address || '',
      priority: getStopPriority(s),
      items: s.items || [],
      weight: s.weight || 0,
      location: loc,
      lat: loc?.lat ?? s.lat,
      lng: loc?.lng ?? s.lng,
      ...s,
    };
  });
}

/**
 * Compute the baseline (unoptimized) route cost using the input order.
 * @param {Array<object>} stops
 * @param {object} warehouse
 * @returns {object} { distance, time }
 */
function computeBaseline(stops, warehouse) {
  const points = [warehouse, ...stops];
  const coords = points.map((p) => p.location);
  const { distances, durations } = buildDistanceMatrixSync(stops, warehouse);
  // Baseline = input visiting order (depot -> stops in order -> depot).
  const order = [0, ...stops.map((_, i) => i + 1), 0];
  let distance = 0;
  let time = 0;
  for (let i = 0; i < order.length - 1; i++) {
    distance += distances[order[i]][order[i + 1]];
    time += durations[order[i]][order[i + 1]];
  }
  return { distance, time, distances, durations, points };
}

/**
 * Optimize a route.
 * @param {object} input
 * @param {Array<object>} input.stops - delivery stops with { id, name/customer, priority, location }
 * @param {object} [input.warehouse] - depot { id, name, location }
 * @param {Array<object>} [input.drivers] - available drivers
 * @param {string} [input.mode] - optimization mode (shortest/fastest/balanced/fuel_efficient)
 * @param {string} [input.solver] - solver name
 * @param {object} [input.options] - engine options (startTime, completedCount, etc.)
 * @returns {object} full optimization result
 */
export function optimizeRoute(optimizationInput) {
  const { stops: rawStops, warehouse, drivers, mode, solver, options = {} } = optimizationInput;

  const stops = normalizeStops(rawStops || []);
  const depot = warehouse || DEFAULT_WAREHOUSE;

  // Validation.
  const validation = validateStops(stops);
  if (!validation.valid) {
    return {
      success: false,
      error: `${validation.missing.length} stop(s) missing coordinates`,
      missing: validation.missing,
    };
  }

  // 1. Smart driver selection.
  const driverSelection = selectBestDriver(drivers || [], {
    warehouse: depot,
    stops,
    totalWorkload: stops.reduce((s, x) => s + (x.weight || 1), 0),
  });

  // 2. Distance matrix.
  const matrix = buildDistanceMatrixSync(stops, depot);

  // 3. Baseline (unoptimized).
  const baseline = computeBaseline(stops, depot);

  // 4. TSP optimization.
  const returnToDepot = optimizationInput.returnToDepot ?? options.returnToDepot ?? true;
  const weights = getWeightsForMode(mode || options.mode || OPTIMIZATION_MODES.BALANCED);
  const tspResult = solveTsp(matrix.distances, {
    durations: matrix.durations,
    points: matrix.points,
    weights,
    mode: mode || options.mode,
    solver,
    returnToDepot,
  });

  // 5. ETA engine.
  const eta = computeETA(tspResult.order, matrix.durations, matrix.distances, matrix.points, {
    startTime: options.startTime,
    completedCount: options.completedCount,
  });

  // 6. Analytics.
  const analytics = computeAnalytics({
    optimizedDistance: tspResult.totalDistance,
    optimizedTime: tspResult.totalTime,
    unoptimizedDistance: baseline.distance,
    unoptimizedTime: baseline.time,
    totalStops: stops.length,
    completedDeliveries: options.completedCount ?? 0,
    cancelledDeliveries: options.cancelledCount ?? 0,
  });

  // Build ordered stops for UI consumption.
  const orderedStops = tspResult.order
    .filter((idx) => idx !== 0)
    .map((idx) => matrix.points[idx])
    .map((p, i) => ({
      ...p,
      stopNumber: i + 1,
      arrivalTime: eta.stops.find((s) => s.pointId === p.id)?.arrivalTime,
      etaMinutes: eta.stops.find((s) => s.pointId === p.id)?.cumulativeSeconds
        ? Math.round(
            (eta.stops.find((s) => s.pointId === p.id).cumulativeSeconds) / 60
          )
        : 0,
    }));

  // 7. Persist history.
  const historyRecord = recordOptimization({
    stopsCount: stops.length,
    mode: mode || options.mode || OPTIMIZATION_MODES.BALANCED,
    solver: tspResult.solver,
    source: matrix.source,
    totalDistance: tspResult.totalDistance,
    totalTime: tspResult.totalTime,
    driver: driverSelection.driver
      ? { id: driverSelection.driver.id, name: driverSelection.driver.name }
      : null,
    analytics,
    stops: matrix.points.map((p) => ({ id: p.id, name: p.name || p.customer })),
  });

  return {
    success: true,
    warehouse: depot,
    stops: orderedStops,
    order: tspResult.order,
    solver: tspResult.solver,
    mode: mode || options.mode || OPTIMIZATION_MODES.BALANCED,
    matrixSource: matrix.source,
    totalDistance: tspResult.totalDistance,
    totalTime: tspResult.totalTime,
    driver: driverSelection.driver,
    driverScore: driverSelection.score,
    driverRationale: driverSelection.rationale,
    eta,
    analytics,
    historyId: historyRecord.id,
    createdAt: historyRecord.createdAt,
    weights,
  };
}

/**
 * Re-optimize an existing route from a recalc trigger.
 * @param {string} trigger - RECALCULATION_TRIGGERS key
 * @param {object} input - same as optimizeRoute input
 * @returns {object}
 */
export function recalculateRoute(trigger, input) {
  // eslint-disable-next-line no-console
  console.info(`[RouteMind AI] Recalculating route due to: ${trigger}`);
  return optimizeRoute(input);
}

/**
 * Optimize a single leg / next-stop ETA.
 * @param {object} current
 * @param {object} target
 * @returns {object}
 */
export { computeNextStopETA };

/**
 * Re-export useful sub-modules for advanced consumers.
 * NOTE: 'optimizeRoute' is intentionally NOT re-exported from './tspSolver'
 * to avoid a name collision with the facade defined above in this module.
 */
export { buildDistanceMatrixSync } from './distanceMatrix';
export { getWeightsForMode, computeRouteCost, totalTourDistance } from './objectiveFunction';
export { solveTsp, SOLVERS, DEFAULT_SOLVER } from './tspSolver';
export { getStopPriority, sortByPriority, countByPriority, isUrgent, isVip } from './priorityEngine';
export { selectBestDriver } from './driverAssignment';
export { computeETA } from './etaEngine';
export { shouldRecalculate } from './recalculationEngine';
export { computeAnalytics } from './analyticsEngine';
export { recordOptimization, getOptimizationHistory, getHistorySummary, getOptimizationById, clearOptimizationHistory } from './optimizationHistory';
export { validateStops, hasLocation, haversineDistance } from './geoUtils';
export { DEFAULT_WAREHOUSE, OPTIMIZATION_MODES };

/**
 * Default export: the engine facade.
 */
const OptimizationEngine = {
  optimizeRoute,
  recalculateRoute,
  computeNextStopETA,
  constants: { DEFAULT_WAREHOUSE, OPTIMIZATION_MODES },
};

export default OptimizationEngine;
