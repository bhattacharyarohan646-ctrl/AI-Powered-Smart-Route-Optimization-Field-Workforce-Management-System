/**
 * Optimization History store.
 *
 * Persists optimized routes, optimization history, distance matrices, ETA
 * history, driver assignments, delivery order, and AI decisions.
 *
 * In mock mode this uses localStorage as a lightweight database. When a real
 * backend (Firebase/API) is configured, this module can be swapped for the
 * persistence layer without changing consumer code.
 */

import { generateId } from '../../utils/helpers';

const STORAGE_KEY = 'routemind_optimization_history';

/**
 * Read the full optimization history from storage.
 * @returns {Array<object>}
 */
export function getOptimizationHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Persist the full history array.
 * @param {Array<object>} history
 */
function saveHistory(history) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Storage may be unavailable (private mode); fail silently.
  }
}

/**
 * Record a single optimization run.
 * @param {object} record - partial record to store
 * @returns {object} the stored record
 */
export function recordOptimization(record = {}) {
  const history = getOptimizationHistory();
  const entry = {
    id: generateId('opt'),
    createdAt: new Date().toISOString(),
    ...record,
  };
  history.unshift(entry);
  // Keep the most recent 100 entries.
  saveHistory(history.slice(0, 100));
  return entry;
}

/**
 * Get a single optimization record by id.
 * @param {string} id
 * @returns {object|undefined}
 */
export function getOptimizationById(id) {
  return getOptimizationHistory().find((r) => r.id === id);
}

/**
 * Clear all optimization history.
 */
export function clearOptimizationHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Get analytics summary aggregated across stored history.
 * @returns {object}
 */
export function getHistorySummary() {
  const history = getOptimizationHistory();
  if (!history.length) {
    return {
      totalOptimizations: 0,
      totalDistanceSaved: 0,
      totalFuelSaved: 0,
      totalTimeSaved: 0,
      avgOptimizationPct: 0,
      totalStopsOptimized: 0,
    };
  }

  const totals = history.reduce(
    (acc, h) => {
      acc.totalDistanceSaved += h.analytics?.distanceSaved || h.distanceSaved || 0;
      acc.totalFuelSaved += h.analytics?.fuelSaved || h.fuelSaved || 0;
      acc.totalTimeSaved += h.analytics?.timeSaved || h.timeSaved || 0;
      acc.totalStopsOptimized += h.stops?.length || h.totalStops || 0;
      return acc;
    },
    { totalDistanceSaved: 0, totalFuelSaved: 0, totalTimeSaved: 0, totalStopsOptimized: 0 }
  );

  const avgOptimizationPct =
    history.reduce(
      (s, h) => s + (h.analytics?.optimizationPct || h.optimizationPct || 0),
      0
    ) / history.length;

  return {
    totalOptimizations: history.length,
    ...totals,
    avgOptimizationPct,
  };
}
