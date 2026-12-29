/**
 * TSP Solver — the heart of the RouteMind AI optimization engine.
 *
 * Solves the Travelling Salesman Problem to find the most efficient visiting
 * order for multiple stops. The solver is a production-grade metaheuristic pipeline:
 *
 *   1. Nearest-Neighbor construction (fast, good starting tour)
 *   2. 2-opt local search (removes path crossings, improves tour)
 *   3. Simulated Annealing (escapes local minima for near-optimal results)
 *
 * Supports:
 *   - Return to Depot (Closed TSP Loop: Depot -> Stops -> Depot)
 *   - Finish at Last Delivery (Open TSP Path: Depot -> Stops)
 *   - Priority weighting / urgency penalization
 */

import { computeRouteCost, totalTourDistance, getWeightsForMode } from './objectiveFunction';
import { SOLVER_CONFIG, OPTIMIZATION_MODES } from '../../constants/optimization';

/**
 * Construct a nearest-neighbor feasible tour starting from the depot.
 * @param {number[][]} distances
 * @param {boolean} [returnToDepot=true]
 * @returns {Array<number>} tour order
 */
function nearestNeighbor(distances, returnToDepot = true) {
  const n = distances.length;
  if (n <= 1) return [0];

  const visited = new Array(n).fill(false);
  const order = [0];
  visited[0] = true;
  let current = 0;

  while (order.length < n) {
    let best = -1;
    let bestDist = Infinity;
    for (let j = 0; j < n; j++) {
      if (!visited[j] && distances[current][j] < bestDist) {
        bestDist = distances[current][j];
        best = j;
      }
    }
    if (best === -1) break;
    visited[best] = true;
    order.push(best);
    current = best;
  }

  if (returnToDepot) {
    order.push(0); // return to depot
  }
  return order;
}

/**
 * 2-opt local search to improve the tour.
 * Reverses segments to remove crossings and reduce total length.
 * @param {Array<number>} tour
 * @param {number[][]} distances
 * @param {number} maxIterations
 * @param {boolean} returnToDepot
 * @returns {Array<number>} improved tour
 */
function twoOpt(tour, distances, maxIterations = SOLVER_CONFIG.TWO_OPT_MAX_ITERATIONS, returnToDepot = true) {
  let improved = true;
  let iteration = 0;
  let best = tour.slice();
  const endLimit = returnToDepot ? best.length - 1 : best.length;

  while (improved && iteration < maxIterations) {
    improved = false;
    iteration++;
    for (let i = 1; i < endLimit - 1; i++) {
      for (let j = i + 1; j < endLimit; j++) {
        const nextJ = j + 1 < best.length ? best[j + 1] : null;
        let delta = 0;

        if (nextJ !== null) {
          delta =
            distances[best[i - 1]][best[i]] +
            distances[best[j]][nextJ] -
            distances[best[i - 1]][best[j]] -
            distances[best[i]][nextJ];
        } else {
          // Open tour end
          delta = distances[best[i - 1]][best[i]] - distances[best[i - 1]][best[j]];
        }

        if (delta > 1e-9) {
          best = [
            ...best.slice(0, i),
            ...best.slice(i, j + 1).reverse(),
            ...best.slice(j + 1),
          ];
          improved = true;
        }
      }
    }
  }
  return best;
}

/**
 * Compute total tour length from a distances matrix.
 * @param {Array<number>} tour
 * @param {number[][]} distances
 * @returns {number}
 */
function tourLength(tour, distances) {
  let total = 0;
  for (let i = 0; i < tour.length - 1; i++) {
    total += distances[tour[i]][tour[i + 1]];
  }
  return total;
}

/**
 * Simulated annealing to find a near-optimal tour.
 */
function simulatedAnnealing(
  initialTour,
  distances,
  durations,
  points,
  weights,
  config,
  returnToDepot = true
) {
  let current = initialTour.slice();
  let currentCost = computeRouteCost(
    current,
    distances,
    durations,
    points,
    weights
  ).cost;
  let best = current.slice();
  let bestCost = currentCost;

  let temp = config.ANNEALING_START_TEMP;
  const cooling = config.ANNEALING_COOLING;
  const maxIter = config.ANNEALING_MAX_ITERATIONS;
  const maxRange = returnToDepot ? current.length - 2 : current.length - 1;

  for (let iter = 0; iter < maxIter; iter++) {
    if (maxRange <= 1) break;
    const i = 1 + Math.floor(Math.random() * maxRange);
    let j = 1 + Math.floor(Math.random() * maxRange);
    if (j === i) continue;

    const neighbor = current.slice();
    const [lo, hi] = i < j ? [i, j] : [j, i];
    neighbor.splice(lo, hi - lo + 1, ...neighbor.slice(lo, hi + 1).reverse());

    const neighborCost = computeRouteCost(
      neighbor,
      distances,
      durations,
      points,
      weights
    ).cost;

    const delta = neighborCost - currentCost;
    if (delta < 0 || Math.random() < Math.exp(-delta / temp)) {
      current = neighbor;
      currentCost = neighborCost;
      if (currentCost < bestCost) {
        best = current.slice();
        bestCost = currentCost;
      }
    }
    temp *= cooling;
  }
  return best;
}

/**
 * Metaheuristic TSP solver implementation.
 */
const metaheuristicSolver = {
  name: 'aitsp-metaheuristic',

  solve(distances, options = {}) {
    const { durations, points, weights, returnToDepot = true } = options;
    const n = distances.length;

    if (n === 0) {
      return { order: [], totalDistance: 0, totalTime: 0, solver: this.name };
    }
    if (n === 1) {
      return { order: [0], totalDistance: 0, totalTime: 0, solver: this.name };
    }

    // 1. Nearest-neighbor construction
    let tour = nearestNeighbor(distances, returnToDepot);

    // 2. 2-opt local search
    if (SOLVER_CONFIG.TWO_OPT) {
      tour = twoOpt(tour, distances, SOLVER_CONFIG.TWO_OPT_MAX_ITERATIONS, returnToDepot);
    }

    // 3. Simulated annealing for larger problems
    if (
      SOLVER_CONFIG.SIMULATED_ANNEALING &&
      n >= SOLVER_CONFIG.ANNEALING_THRESHOLD
    ) {
      tour = simulatedAnnealing(tour, distances, durations, points, weights, SOLVER_CONFIG, returnToDepot);
    }

    // Final 2-opt polish
    if (SOLVER_CONFIG.TWO_OPT) {
      tour = twoOpt(tour, distances, SOLVER_CONFIG.TWO_OPT_MAX_ITERATIONS, returnToDepot);
    }

    const totalDistance = tourLength(tour, distances);
    const totalTime = computeRouteCost(tour, distances, durations, points, weights).time;

    return {
      order: tour,
      totalDistance: Number(totalDistance.toFixed(2)),
      totalTime: Math.round(totalTime),
      solver: this.name,
    };
  },
};

export const SOLVERS = {
  [metaheuristicSolver.name]: metaheuristicSolver,
};

export const DEFAULT_SOLVER = metaheuristicSolver.name;

export function solveTsp(distances, options = {}) {
  const solverName = options.solver || DEFAULT_SOLVER;
  const solver = SOLVERS[solverName] || metaheuristicSolver;
  return solver.solve(distances, options);
}

export function optimizeRoute(tspInput) {
  const { distances, durations, points, mode, solver, returnToDepot } = tspInput;
  const weights = getWeightsForMode(mode);
  return solveTsp(distances, { durations, points, weights, mode, solver, returnToDepot });
}

export default { solveTsp, optimizeRoute, SOLVERS, DEFAULT_SOLVER };
