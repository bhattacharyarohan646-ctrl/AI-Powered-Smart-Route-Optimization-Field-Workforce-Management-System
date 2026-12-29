import { computeRouteDistance, nowMs } from './utils';

export const MAX_BRUTE_FORCE_STOPS = 9;

/**
 * Exact Brute Force TSP solver checking all (n - 1)! permutations starting from depot 0.
 * Strictly limited to 9 or fewer stops to prevent factorial explosion.
 *
 * @param {number[][]} matrix
 * @param {object} [options]
 * @param {boolean} [options.returnToDepot=true]
 * @returns {{order: number[], totalDistanceKm: number, runtimeMs: number}}
 */
export function solveBruteForce(matrix, options = {}) {
  const { returnToDepot = true } = options;
  const n = Array.isArray(matrix) ? matrix.length : 0;

  if (n > MAX_BRUTE_FORCE_STOPS) {
    throw new Error(
      `Brute Force is limited to ${MAX_BRUTE_FORCE_STOPS} or fewer stops (received ${n}).`
    );
  }

  const start = nowMs();
  if (n === 0) return { order: [], totalDistanceKm: 0, runtimeMs: 0 };
  if (n === 1) return { order: [0], totalDistanceKm: 0, runtimeMs: Number((nowMs() - start).toFixed(4)) };

  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  let bestOrder = [0, ...rest];
  let bestDistance = computeRouteDistance(bestOrder, matrix, returnToDepot);

  // Heap's algorithm over `rest`
  const c = new Array(rest.length).fill(0);
  let i = 0;
  while (i < rest.length) {
    if (c[i] < i) {
      const swapIdx = i % 2 === 0 ? 0 : c[i];
      [rest[swapIdx], rest[i]] = [rest[i], rest[swapIdx]];

      const candidate = [0, ...rest];
      const dist = computeRouteDistance(candidate, matrix, returnToDepot);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestOrder = candidate;
      }

      c[i] += 1;
      i = 0;
    } else {
      c[i] = 0;
      i += 1;
    }
  }

  const runtimeMs = Number((nowMs() - start).toFixed(4));
  return { order: bestOrder, totalDistanceKm: bestDistance, runtimeMs };
}
