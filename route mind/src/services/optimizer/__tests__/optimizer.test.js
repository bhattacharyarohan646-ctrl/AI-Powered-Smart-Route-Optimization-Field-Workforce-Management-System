import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  solveNaive,
  solveNearestNeighbor,
  solveTwoOpt,
  solveGenetic,
  solveBruteForce,
  getDistanceMatrix,
  clearMatrixCache,
  buildHaversineMatrix,
  runBenchmark,
} from '../index';
import { computeRouteDistance } from '../utils';

const SMALL_STOPS = [
  { id: 'depot', name: 'Depot', lat: 22.5726, lng: 88.3639 },
  { id: 's1', name: 'Salt Lake', lat: 22.5867, lng: 88.4172 },
  { id: 's2', name: 'Howrah', lat: 22.5958, lng: 88.2636 },
  { id: 's3', name: 'Ballygunge', lat: 22.528, lng: 88.3659 },
  { id: 's4', name: 'Behala', lat: 22.4982, lng: 88.3133 },
  { id: 's5', name: 'Dum Dum', lat: 22.642, lng: 88.4312 },
];

function assertValidPermutation(order, n) {
  expect(Array.isArray(order)).toBe(true);
  expect(order).toHaveLength(n);
  expect(order[0]).toBe(0);
  const unique = new Set(order);
  expect(unique.size).toBe(n);
  for (let i = 0; i < n; i++) {
    expect(unique.has(i)).toBe(true);
  }
}

describe('Stage A — Route Optimization Algorithms', () => {
  const matrix = buildHaversineMatrix(SMALL_STOPS);

  beforeEach(() => {
    clearMatrixCache();
    vi.restoreAllMocks();
  });

  it('1-3. Every algorithm returns a valid permutation with no missing or duplicate stops', () => {
    const solvers = [solveNaive, solveNearestNeighbor, solveTwoOpt, solveGenetic, solveBruteForce];
    for (const solver of solvers) {
      const result = solver(matrix, { returnToDepot: true, seed: 42 });
      assertValidPermutation(result.order, SMALL_STOPS.length);
      expect(typeof result.totalDistanceKm).toBe('number');
      expect(result.totalDistanceKm).toBeGreaterThan(0);
      expect(typeof result.runtimeMs).toBe('number');
      expect(result.runtimeMs).toBeGreaterThanOrEqual(0);
    }
  });

  it('4. 2-Opt does not worsen the initial route', () => {
    const initialOrder = [0, 3, 1, 5, 2, 4];
    const initialDistance = computeRouteDistance(initialOrder, matrix, true);
    const improved = solveTwoOpt(matrix, { initialOrder, returnToDepot: true });
    expect(improved.totalDistanceKm).toBeLessThanOrEqual(initialDistance);
    assertValidPermutation(improved.order, SMALL_STOPS.length);
  });

  it('5-6. Brute Force returns the optimal result and is no worse than any other algorithm', () => {
    const optimal = solveBruteForce(matrix, { returnToDepot: true });
    const naive = solveNaive(matrix, { returnToDepot: true });
    const nn = solveNearestNeighbor(matrix, { returnToDepot: true });
    const twoOpt = solveTwoOpt(matrix, { returnToDepot: true });
    const ga = solveGenetic(matrix, { returnToDepot: true, seed: 42 });

    expect(optimal.totalDistanceKm).toBeLessThanOrEqual(naive.totalDistanceKm);
    expect(optimal.totalDistanceKm).toBeLessThanOrEqual(nn.totalDistanceKm);
    expect(optimal.totalDistanceKm).toBeLessThanOrEqual(twoOpt.totalDistanceKm);
    expect(optimal.totalDistanceKm).toBeLessThanOrEqual(ga.totalDistanceKm);
  });

  it('refuses Brute Force when stops > 9 and benchmark skips it cleanly', async () => {
    const elevenStops = Array.from({ length: 11 }, (_, i) => ({
      id: `p_${i}`,
      name: `Point ${i}`,
      lat: 22.5 + i * 0.01,
      lng: 88.3 + (i % 3) * 0.02,
    }));
    const largeMatrix = buildHaversineMatrix(elevenStops);
    expect(() => solveBruteForce(largeMatrix)).toThrow(/9 or fewer/);

    const bench = await runBenchmark({ stops: elevenStops, mode: 'haversine', runs: 1 });
    const bfRow = bench.results.find((r) => r.id === 'brute_force');
    expect(bfRow.skipped).toBe(true);
    expect(bench.optimalBaseline).toBeNull();
  });

  it('7. Genetic Algorithm works deterministically with a fixed seed', () => {
    const run1 = solveGenetic(matrix, { seed: 12345, populationSize: 40, generations: 80 });
    const run2 = solveGenetic(matrix, { seed: 12345, populationSize: 40, generations: 80 });
    assertValidPermutation(run1.order, SMALL_STOPS.length);
    expect(run1.order).toEqual(run2.order);
    expect(run1.totalDistanceKm).toBe(run2.totalDistanceKm);
  });

  it('8. Haversine fallback works when OSRM fails and caches Haversine matrices', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const res = await getDistanceMatrix(SMALL_STOPS, {
      mode: 'osrm',
      osrmUrl: 'https://osrm.invalid.local',
      timeoutMs: 1000,
    });
    expect(res.method).toBe('haversine');
    expect(res.requestedMethod).toBe('osrm');
    expect(res.fallbackUsed).toBe(true);
    expect(res.fallbackReason).toContain('Network down');
    expect(res.matrix).toHaveLength(SMALL_STOPS.length);

    const h1 = await getDistanceMatrix(SMALL_STOPS, { mode: 'haversine' });
    const h2 = await getDistanceMatrix(SMALL_STOPS, { mode: 'haversine' });
    expect(h1.cached).toBe(false);
    expect(h2.cached).toBe(true);
  });

  it('9. Invalid coordinates are handled safely', async () => {
    const invalidStops = [
      { id: 'a', name: 'Valid', lat: 22.57, lng: 88.36 },
      { id: 'b', name: 'Broken', lat: 'not-a-number', lng: 88.4 },
    ];
    expect(() => buildHaversineMatrix(invalidStops)).toThrow(/Invalid or missing coordinates/);
    await expect(getDistanceMatrix([{ id: 'x', lat: 999, lng: 88.3 }])).rejects.toThrow(
      /Invalid or missing coordinates/
    );
  });
});
