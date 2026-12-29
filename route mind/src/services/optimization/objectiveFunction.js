/**
 * Objective function for the TSP solver.
 *
 * Computes the weighted cost of a given route order. Minimizing this value
 * yields the most efficient delivery sequence across multiple objectives:
 *   - Total Distance
 *   - Total Travel Time
 *   - Fuel Consumption
 *   - Driver Workload
 *   - Delivery Delay
 *
 * The weights come from constants/optimization.js and can be tuned per-mode.
 */

import {
  OBJECTIVE_WEIGHTS,
  TRAVEL,
  OPTIMIZATION_MODES,
  DELIVERY_PRIORITY_ORDER,
} from '../../constants/optimization';

/**
 * Build a weight profile for a given optimization mode.
 * @param {string} mode
 * @returns {object} { distance, time, fuel, workload, delay }
 */
export function getWeightsForMode(mode = OPTIMIZATION_MODES.BALANCED) {
  switch (mode) {
    case OPTIMIZATION_MODES.SHORTEST:
      return { distance: 1.5, time: 0.4, fuel: 0.6, workload: 0.2, delay: 0.5 };
    case OPTIMIZATION_MODES.FASTEST:
      return { distance: 0.3, time: 1.6, fuel: 0.4, workload: 0.2, delay: 0.8 };
    case OPTIMIZATION_MODES.FUEL_EFFICIENT:
      return { distance: 0.8, time: 0.3, fuel: 1.6, workload: 0.2, delay: 0.4 };
    case OPTIMIZATION_MODES.BALANCED:
    default:
      return {
        distance: OBJECTIVE_WEIGHTS.DISTANCE,
        time: OBJECTIVE_WEIGHTS.TIME,
        fuel: OBJECTIVE_WEIGHTS.FUEL,
        workload: OBJECTIVE_WEIGHTS.WORKLOAD,
        delay: OBJECTIVE_WEIGHTS.DELAY,
      };
  }
}

/**
 * Compute cost of a tour.
 * @param {Array<number>} order - indices into the distances matrix (0 = depot)
 * @param {number[][]} distances - distance matrix (km)
 * @param {number[][]} durations - duration matrix (seconds)
 * @param {Array<object>} points - points; indices 1.. match stops with priority
 * @param {object} [weights]
 * @returns {{cost:number, distance:number, time:number, fuel:number, workload:number, delay:number, breakdown:object}}
 */
export function computeRouteCost(
  order,
  distances,
  durations,
  points,
  weights = getWeightsForMode()
) {
  let distance = 0;
  let time = 0;

  for (let i = 0; i < order.length - 1; i++) {
    const a = order[i];
    const b = order[i + 1];
    distance += distances[a][b];
    time += durations[a][b];
  }

  // Fuel consumption in litres.
  const fuel = (distance / 100) * TRAVEL.FUEL_L_PER_100KM;
  // Workload proxy: cumulative km driven acts as fatigue proxy.
  const workload = distance * TRAVEL.WORKLOAD_PER_KM;

  // Delay penalty: penalize d-service-time beyond a soft threshold.
  const serviceTime = TRAVEL.SERVICE_TIME_S;
  const softTimeLimit = 4 * 3600; // 4 hours soft delivery window
  const delay = Math.max(0, time - softTimeLimit) / 3600; // hours over limit

  // Priority penalty: rewards placing high-priority stops earlier.
  let priorityPenalty = 0;
  if (points && points.length) {
    for (let i = 0; i < order.length; i++) {
      const p = points[order[i]];
      if (!p || !p.priority) continue;
      const priorityRank = DELIVERY_PRIORITY_ORDER[p.priority] ?? 4;
      // Earlier position (smaller i) => lower penalty.
      priorityPenalty += (i / Math.max(1, order.length - 1)) * (priorityRank + 1);
    }
  }

  const cost =
    weights.distance * distance +
    weights.time * (time / 3600) +
    weights.fuel * fuel +
    weights.workload * workload +
    weights.delay * delay +
    priorityPenalty * 0.5;

  return {
    cost,
    distance,
    time,
    fuel,
    workload,
    delay,
    priorityPenalty,
    breakdown: weights,
  };
}

/**
 * Total distance for a tour (pure distance, no weights).
 * @param {Array<number>} order
 * @param {number[][]} distances
 * @returns {number}
 */
export function totalTourDistance(order, distances) {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += distances[order[i]][order[i + 1]];
  }
  return total;
}
