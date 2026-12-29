import {
  solveNaive,
  solveNearestNeighbor,
  solveTwoOpt,
  solveGenetic,
  solveBruteForce,
  MAX_BRUTE_FORCE_STOPS,
  getDistanceMatrix,
  runBenchmark,
} from '../../src/services/optimizer/index.js';

export const SUPPORTED_ALGORITHMS = {
  naive: { name: 'Naive (Input Order)', fn: solveNaive },
  nearest_neighbor: { name: 'Nearest Neighbor', fn: solveNearestNeighbor },
  two_opt: { name: '2-Opt Local Search', fn: solveTwoOpt },
  genetic: { name: 'Genetic Algorithm', fn: solveGenetic },
  brute_force: { name: 'Brute Force (Exact)', fn: solveBruteForce },
};

export async function runServerRouteOptimization({ depot, stops, algorithm = 'two_opt', mode = 'haversine' }) {
  const algoKey = String(algorithm || 'two_opt').toLowerCase();
  const algo = SUPPORTED_ALGORITHMS[algoKey];
  if (!algo) {
    throw new Error(`Unsupported algorithm "${algorithm}".`);
  }

  const points = [depot, ...stops];
  if (algoKey === 'brute_force' && points.length > MAX_BRUTE_FORCE_STOPS) {
    throw new Error(`Brute Force is limited to ${MAX_BRUTE_FORCE_STOPS} or fewer points.`);
  }

  const matrixInfo = await getDistanceMatrix(points, {
    mode,
    osrmUrl: process.env.OSRM_URL,
  });

  const naiveRes = solveNaive(matrixInfo.matrix, { returnToDepot: true });
  const optRes = algo.fn(matrixInfo.matrix, { returnToDepot: true, seed: 42 });

  const savingKm = Number((naiveRes.totalDistanceKm - optRes.totalDistanceKm).toFixed(2));
  const savingPercent =
    naiveRes.totalDistanceKm > 0
      ? Number(((savingKm / naiveRes.totalDistanceKm) * 100).toFixed(2))
      : 0;

  return {
    algorithm: algo.name,
    algorithmId: algoKey,
    distanceMethod: matrixInfo.method,
    fallbackUsed: matrixInfo.fallbackUsed,
    accuracyNote: matrixInfo.accuracyNote,
    orderedStops: optRes.order.map((idx) => points[idx]),
    orderIndices: optRes.order,
    totalDistanceKm: optRes.totalDistanceKm,
    originalDistanceKm: naiveRes.totalDistanceKm,
    distanceSavedKm: savingKm,
    savingPercent,
    runtimeMs: optRes.runtimeMs,
  };
}

export async function runServerAlgorithmComparison({ depot, stops, mode = 'haversine' }) {
  return runBenchmark({
    depot,
    stops,
    mode,
    osrmUrl: process.env.OSRM_URL,
    runs: 3,
    seed: 42,
    returnToDepot: true,
  });
}
