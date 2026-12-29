import { solveNaive } from './naive';
import { solveNearestNeighbor } from './nearestNeighbor';
import { solveTwoOpt } from './twoOpt';
import { solveGenetic } from './genetic';
import { solveBruteForce, MAX_BRUTE_FORCE_STOPS } from './bruteForce';
import { getDistanceMatrix, clearMatrixCache, buildHaversineMatrix, buildOSRMMatrix } from './distanceAdapter';
import { validateCoordinatePoints } from './utils';

export const ALGORITHMS = Object.freeze([
  { id: 'naive', name: 'Naive (Input Order)', runner: solveNaive },
  { id: 'nearest_neighbor', name: 'Nearest Neighbor', runner: solveNearestNeighbor },
  { id: 'two_opt', name: '2-Opt Local Search', runner: solveTwoOpt },
  { id: 'genetic', name: 'Genetic Algorithm', runner: solveGenetic },
  { id: 'brute_force', name: 'Brute Force (Exact)', runner: solveBruteForce },
]);

/**
 * Run all applicable algorithms on an identical dataset and identical distance matrix.
 * Measures repeated runs for reliable average runtime.
 *
 * @param {object} params
 * @param {Array<object>} params.stops - stops (first element is depot if `depot` is not passed)
 * @param {object} [params.depot] - optional depot prepended to stops
 * @param {'haversine'|'osrm'} [params.mode='haversine']
 * @param {string} [params.osrmUrl]
 * @param {number} [params.runs=3]
 * @param {number} [params.seed=42]
 * @param {boolean} [params.returnToDepot=true]
 * @returns {Promise<object>}
 */
export async function runBenchmark({
  stops,
  depot = null,
  mode = 'haversine',
  osrmUrl,
  runs = 3,
  seed = 42,
  returnToDepot = true,
} = {}) {
  const points = depot ? [depot, ...(stops || [])] : [...(stops || [])];
  validateCoordinatePoints(points);

  const matrixInfo = await getDistanceMatrix(points, { mode, osrmUrl });
  const { matrix } = matrixInfo;
  const repeatCount = Math.max(1, Number(runs) || 1);

  const results = [];
  let naiveDistance = null;
  let optimalDistance = null;

  for (const algo of ALGORITHMS) {
    if (algo.id === 'brute_force' && points.length > MAX_BRUTE_FORCE_STOPS) {
      results.push({
        id: algo.id,
        name: algo.name,
        skipped: true,
        skipReason: `Limited to ${MAX_BRUTE_FORCE_STOPS} or fewer stops`,
        order: null,
        totalDistanceKm: null,
        runtimeMs: null,
        savingPercent: null,
        optimalGapPercent: null,
      });
      continue;
    }

    let totalRuntime = 0;
    let lastResult = null;
    for (let r = 0; r < repeatCount; r++) {
      lastResult = algo.runner(matrix, { returnToDepot, seed });
      totalRuntime += lastResult.runtimeMs;
    }

    const avgRuntimeMs = Number((totalRuntime / repeatCount).toFixed(4));
    if (algo.id === 'naive') {
      naiveDistance = lastResult.totalDistanceKm;
    }
    if (algo.id === 'brute_force') {
      optimalDistance = lastResult.totalDistanceKm;
    }

    results.push({
      id: algo.id,
      name: algo.name,
      skipped: false,
      order: lastResult.order,
      totalDistanceKm: lastResult.totalDistanceKm,
      runtimeMs: avgRuntimeMs,
      savingPercent: null,
      optimalGapPercent: null,
    });
  }

  // Compute Saving % (vs Naive) and Optimal Gap % (vs Brute Force when available)
  for (const row of results) {
    if (row.skipped) continue;
    if (naiveDistance && naiveDistance > 0) {
      row.savingPercent = Number((((naiveDistance - row.totalDistanceKm) / naiveDistance) * 100).toFixed(2));
    } else {
      row.savingPercent = 0;
    }
    if (optimalDistance !== null && optimalDistance > 0) {
      row.optimalGapPercent = Number((((row.totalDistanceKm - optimalDistance) / optimalDistance) * 100).toFixed(2));
    }
  }

  const executed = results.filter((r) => !r.skipped);
  const fastest = executed.reduce((best, r) => (!best || r.runtimeMs < best.runtimeMs ? r : best), null);
  const shortest = executed.reduce((best, r) => (!best || r.totalDistanceKm < best.totalDistanceKm ? r : best), null);
  const optimalBaseline = results.find((r) => r.id === 'brute_force' && !r.skipped) || null;

  return {
    stopCount: points.length,
    points,
    returnToDepot,
    runs: repeatCount,
    seed,
    distanceMethod: matrixInfo.method,
    requestedMethod: matrixInfo.requestedMethod,
    fallbackUsed: matrixInfo.fallbackUsed,
    fallbackReason: matrixInfo.fallbackReason,
    cached: matrixInfo.cached,
    accuracyNote: matrixInfo.accuracyNote,
    results,
    fastestAlgorithm: fastest,
    shortestAlgorithm: shortest,
    optimalBaseline,
  };
}

export {
  solveNaive,
  solveNearestNeighbor,
  solveTwoOpt,
  solveGenetic,
  solveBruteForce,
  MAX_BRUTE_FORCE_STOPS,
  getDistanceMatrix,
  clearMatrixCache,
  buildHaversineMatrix,
  buildOSRMMatrix,
};
