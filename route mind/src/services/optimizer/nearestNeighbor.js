import { computeRouteDistance, nowMs } from './utils';

/**
 * Nearest Neighbor greedy heuristic starting from depot index 0.
 * @param {number[][]} matrix
 * @param {object} [options]
 * @param {boolean} [options.returnToDepot=true]
 * @returns {{order: number[], totalDistanceKm: number, runtimeMs: number}}
 */
export function solveNearestNeighbor(matrix, options = {}) {
  const { returnToDepot = true } = options;
  const start = nowMs();
  const n = Array.isArray(matrix) ? matrix.length : 0;

  if (n === 0) return { order: [], totalDistanceKm: 0, runtimeMs: 0 };
  if (n === 1) return { order: [0], totalDistanceKm: 0, runtimeMs: Number((nowMs() - start).toFixed(4)) };

  const visited = new Array(n).fill(false);
  const order = [0];
  visited[0] = true;
  let current = 0;

  while (order.length < n) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let j = 0; j < n; j++) {
      if (!visited[j] && matrix[current][j] < bestDist) {
        bestDist = matrix[current][j];
        bestIdx = j;
      }
    }
    if (bestIdx === -1) break;
    visited[bestIdx] = true;
    order.push(bestIdx);
    current = bestIdx;
  }

  const totalDistanceKm = computeRouteDistance(order, matrix, returnToDepot);
  const runtimeMs = Number((nowMs() - start).toFixed(4));
  return { order, totalDistanceKm, runtimeMs };
}
