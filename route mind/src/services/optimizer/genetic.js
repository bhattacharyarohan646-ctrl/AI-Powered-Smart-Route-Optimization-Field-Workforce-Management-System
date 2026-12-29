import { computeRouteDistance, createSeededRng, nowMs } from './utils';
import { solveNearestNeighbor } from './nearestNeighbor';

function shuffleSlice(arr, rng) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Order Crossover (OX1) on stop indices [1..n-1], keeping depot 0 fixed at index 0. */
function orderCrossover(parentA, parentB, rng) {
  const tailA = parentA.slice(1);
  const tailB = parentB.slice(1);
  const len = tailA.length;
  if (len <= 1) return [0, ...tailA];

  const a = Math.floor(rng() * len);
  const b = Math.floor(rng() * len);
  const [start, end] = a < b ? [a, b] : [b, a];

  const childTail = new Array(len).fill(-1);
  const used = new Set();
  for (let i = start; i <= end; i++) {
    childTail[i] = tailA[i];
    used.add(tailA[i]);
  }

  let fillIdx = (end + 1) % len;
  for (let i = 0; i < len; i++) {
    const gene = tailB[(end + 1 + i) % len];
    if (!used.has(gene)) {
      childTail[fillIdx] = gene;
      used.add(gene);
      fillIdx = (fillIdx + 1) % len;
    }
  }

  return [0, ...childTail];
}

function mutateSwap(route, rng) {
  const len = route.length;
  if (len <= 3) return route;
  const copy = route.slice();
  const i = 1 + Math.floor(rng() * (len - 1));
  const j = 1 + Math.floor(rng() * (len - 1));
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

function tournamentSelect(population, fitnesses, rng, k = 3) {
  let bestIdx = Math.floor(rng() * population.length);
  for (let i = 1; i < k; i++) {
    const candidateIdx = Math.floor(rng() * population.length);
    if (fitnesses[candidateIdx] > fitnesses[bestIdx]) {
      bestIdx = candidateIdx;
    }
  }
  return population[bestIdx];
}

/**
 * Genetic Algorithm TSP solver with tournament selection, OX1 crossover, swap mutation, elitism, and optional seed.
 * @param {number[][]} matrix
 * @param {object} [options]
 * @param {number} [options.populationSize=60]
 * @param {number} [options.generations=120]
 * @param {number} [options.mutationRate=0.15]
 * @param {number} [options.elitismCount=2]
 * @param {number|null} [options.seed=42]
 * @param {boolean} [options.returnToDepot=true]
 * @returns {{order: number[], totalDistanceKm: number, runtimeMs: number}}
 */
export function solveGenetic(matrix, options = {}) {
  const {
    populationSize = 60,
    generations = 120,
    mutationRate = 0.15,
    elitismCount = 2,
    seed = 42,
    returnToDepot = true,
  } = options;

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

  const rng = createSeededRng(seed);
  const nonDepot = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const popSize = Math.max(4, populationSize);
  const eliteN = Math.min(Math.max(1, elitismCount), popSize - 1);

  // Initial population: include Nearest Neighbor seed + random permutations
  let population = [solveNearestNeighbor(matrix, { returnToDepot }).order];
  while (population.length < popSize) {
    population.push([0, ...shuffleSlice(nonDepot, rng)]);
  }

  let bestOrder = population[0];
  let bestDistance = computeRouteDistance(bestOrder, matrix, returnToDepot);

  for (let gen = 0; gen < generations; gen++) {
    const evaluated = population.map((order) => {
      const dist = computeRouteDistance(order, matrix, returnToDepot);
      return { order, dist, fitness: 1 / (dist + 1e-9) };
    });

    evaluated.sort((a, b) => a.dist - b.dist);
    if (evaluated[0].dist < bestDistance) {
      bestDistance = evaluated[0].dist;
      bestOrder = evaluated[0].order.slice();
    }

    const fitnesses = evaluated.map((e) => e.fitness);
    const orderedPop = evaluated.map((e) => e.order);

    // Elitism: carry top routes unchanged
    const nextPop = evaluated.slice(0, eliteN).map((e) => e.order.slice());

    while (nextPop.length < popSize) {
      const p1 = tournamentSelect(orderedPop, fitnesses, rng);
      const p2 = tournamentSelect(orderedPop, fitnesses, rng);
      let child = orderCrossover(p1, p2, rng);
      if (rng() < mutationRate) {
        child = mutateSwap(child, rng);
      }
      nextPop.push(child);
    }
    population = nextPop;
  }

  const runtimeMs = Number((nowMs() - start).toFixed(4));
  return { order: bestOrder, totalDistanceKm: bestDistance, runtimeMs };
}
