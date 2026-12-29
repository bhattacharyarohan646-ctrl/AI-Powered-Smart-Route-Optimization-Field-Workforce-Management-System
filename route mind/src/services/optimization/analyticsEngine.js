/**
 * Analytics Engine.
 *
 * Computes optimization savings and efficiency KPIs after a route is
 * optimized, comparing the optimized route against the unoptimized
 * (input/insertion) order:
 *
 *   - Distance Saved
 *   - Fuel Saved
 *   - Time Saved
 *   - Optimization %
 *   - Driver Efficiency
 *   - Average Delivery Time
 *   - Completed Deliveries / Cancelled Deliveries
 */

import { TRAVEL } from '../../constants/optimization';

/**
 * Compute analytics for an optimized route.
 * @param {object} params
 * @param {number} params.optimizedDistance - km
 * @param {number} params.optimizedTime - seconds
 * @param {number} params.unoptimizedDistance - km (baseline order)
 * @param {number} params.unoptimizedTime - seconds
 * @param {number} params.totalStops
 * @param {number} [params.completedDeliveries]
 * @param {number} [params.cancelledDeliveries]
 * @param {object} [options]
 * @returns {object}
 */
export function computeAnalytics(params, options = {}) {
  const {
    optimizedDistance = 0,
    optimizedTime = 0,
    unoptimizedDistance = 0,
    unoptimizedTime = 0,
    totalStops = 0,
    completedDeliveries = 0,
    cancelledDeliveries = 0,
  } = params;

  const fuelPerKm = TRAVEL.FUEL_L_PER_100KM / 100; // litres / km
  const fuelPrice = TRAVEL.FUEL_PRICE_PER_L;

  // Savings.
  const distanceSaved = Math.max(0, unoptimizedDistance - optimizedDistance);
  const fuelSaved = unoptimizedDistance * fuelPerKm; // litres saved vs zero-travel baseline
  const fuelSavedCost = distanceSaved * fuelPerKm * fuelPrice;
  const timeSaved = Math.max(0, unoptimizedTime - optimizedTime); // seconds

  // Optimization % improvement over baseline.
  const optimizationPct =
    unoptimizedDistance > 0
      ? Math.max(0, ((unoptimizedDistance - optimizedDistance) / unoptimizedDistance) * 100)
      : 0;

  // Driver efficiency: ratio of direct distance to actual, inverse of detour.
  // 1.0 = perfectly direct; lower = more detour.
  const driverEfficiency =
    optimizedDistance > 0
      ? Math.min(100, Math.max(0, (optimizedDistance - distanceSaved) / optimizedDistance) * 100)
      : 0;

  // Average delivery time per stop.
  const avgDeliveryTime =
    totalStops > 0 ? optimizedTime / totalStops : 0;

  return {
    distanceSaved,
    fuelSaved,
    fuelSavedCost,
    timeSaved,
    optimizationPct,
    driverEfficiency,
    avgDeliveryTime,
    totalStops,
    completedDeliveries,
    cancelledDeliveries,
    onTimeRate: totalStops > 0 ? (completedDeliveries / totalStops) * 100 : 0,
  };
}

/**
 * Aggregate analytics across multiple routes.
 * @param {Array<object>} routeAnalytics - array of computeAnalytics results
 * @returns {object}
 */
export function aggregateAnalytics(routeAnalytics = []) {
  const totals = routeAnalytics.reduce(
    (acc, a) => {
      acc.distanceSaved += a.distanceSaved || 0;
      acc.fuelSaved += a.fuelSaved || 0;
      acc.fuelSavedCost += a.fuelSavedCost || 0;
      acc.timeSaved += a.timeSaved || 0;
      acc.completedDeliveries += a.completedDeliveries || 0;
      acc.cancelledDeliveries += a.cancelledDeliveries || 0;
      acc.totalStops += a.totalStops || 0;
      return acc;
    },
    {
      distanceSaved: 0,
      fuelSaved: 0,
      fuelSavedCost: 0,
      timeSaved: 0,
      completedDeliveries: 0,
      cancelledDeliveries: 0,
      totalStops: 0,
    }
  );

  const avgOptimizationPct =
    routeAnalytics.length > 0
      ? routeAnalytics.reduce((s, a) => s + (a.optimizationPct || 0), 0) /
        routeAnalytics.length
      : 0;

  const avgDriverEfficiency =
    routeAnalytics.length > 0
      ? routeAnalytics.reduce((s, a) => s + (a.driverEfficiency || 0), 0) /
        routeAnalytics.length
      : 0;

  return {
    ...totals,
    avgOptimizationPct,
    avgDriverEfficiency,
    avgDeliveryTime:
      totals.totalStops > 0 ? totals.totalStops / totals.completedDeliveries : 0,
  };
}
