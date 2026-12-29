import { computeRouteDistance, nowMs } from './utils';

/**
 * Naive baseline algorithm: visits stops in the exact order entered.
 * @param {number[][]} matrix
 * @param {object} [options]
 * @param {boolean} [options.returnToDepot=true]
 * @returns {{order: number[], totalDistanceKm: number, runtimeMs: number}}
 */
export function solveNaive(matrix, options = {}) {
  const { returnToDepot = true } = options;
  const start = nowMs();
  const n = Array.isArray(matrix) ? matrix.length : 0;
  const order = Array.from({ length: n }, (_, i) => i);
  const totalDistanceKm = computeRouteDistance(order, matrix, returnToDepot);
  const runtimeMs = Number((nowMs() - start).toFixed(4));
  return { order, totalDistanceKm, runtimeMs };
}
