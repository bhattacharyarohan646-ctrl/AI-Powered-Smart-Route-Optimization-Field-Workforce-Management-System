import { computeRouteDistance, nowMs } from './utils';
import { solveNearestNeighbor } from './nearestNeighbor';

/**
 * 2-Opt local search. Reverses route segments to eliminate crossings and reduce total distance.
 * Guaranteed never to return a longer route than its initialOrder for the same distance matrix.
 *
 * @param {number[][]} matrix
 * @param {object} [options]
 * @param {number[]} [options.initialOrder]
 * @param {number} [options.maxIterations=500]
 * @param {boolean} [options.returnToDepot=true]
 * @returns {{order: number[], totalDistanceKm: number, runtimeMs: number}}
 */
export function solveTwoOpt(matrix, options = {}) {
  const { maxIterations = 500, returnToDepot = true } = options;
  const start = nowMs();
  const n = Array.isArray(matrix) ? matrix.length : 0;

  if (n === 0) return { order: [], totalDistanceKm: 0, runtimeMs: 0 };
  if (n <= 2) {
    const order = Array.from({ length: n }, (_, i) => i);
    return {
      order,
      totalDistanceKm: computeRouteDistance(order, matrix, returnToDepot),
      runtimeMs: Number((nowMs() - start).toFixed(4)),
    };
  }

  let bestOrder = Array.isArray(options.initialOrder) && options.initialOrder.length === n
    ? options.initialOrder.slice()
    : solveNearestNeighbor(matrix, { returnToDepot }).order;

  let bestDistance = computeRouteDistance(bestOrder, matrix, returnToDepot);
  let improved = true;
  let iteration = 0;

  while (improved && iteration < maxIterations) {
    improved = false;
    iteration++;
    for (let i = 1; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidate = [
          ...bestOrder.slice(0, i),
          ...bestOrder.slice(i, j + 1).reverse(),
          ...bestOrder.slice(j + 1),
        ];
        const candidateDist = computeRouteDistance(candidate, matrix, returnToDepot);
        if (candidateDist < bestDistance - 1e-9) {
          bestOrder = candidate;
          bestDistance = candidateDist;
          improved = true;
        }
      }
    }
  }

  const runtimeMs = Number((nowMs() - start).toFixed(4));
  return { order: bestOrder, totalDistanceKm: bestDistance, runtimeMs };
}
