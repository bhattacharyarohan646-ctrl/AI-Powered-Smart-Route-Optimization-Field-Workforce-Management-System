/**
 * AI Insights Engine.
 *
 * Produces actionable business recommendations for the Admin dashboard:
 *
 *   - AI Recommendations
 *   - Route Efficiency
 *   - Fuel Savings
 *   - Time Savings
 *   - Delivery Efficiency
 *   - Driver Utilization
 *   - AI Optimization Score
 *   - Company Performance
 *
 * Insights are derived from the AI decision snapshot and the optimization
 * analytics. Each insight includes a rationale and impact level.
 */

import { INSIGHT_IMPACT } from './constants';
import { computeDriverPerformance } from './driverPerformance';

/**
 * Build the AI Insights Dashboard payload.
 * @param {object} ctx
 * @param {Array<object>} ctx.drivers
 * @param {Array<object>} ctx.routes
 * @param {Array<object>} ctx.deliveries
 * @param {object} [ctx.optimization] - analytics from optimization engine
 * @param {object} [ctx.workforce] - workforce analytics result
 * @param {object} [ctx.vehicleHealth] - fleet health summary
 * @param {object} [options]
 * @returns {object}
 */
export function generateInsights({
  drivers = [],
  routes = [],
  deliveries = [],
  optimization = {},
  workforce = {},
  vehicleHealth = {},
} = {}, options = {}) {
  const recommendations = [];

  // --- Route efficiency ---
  const routeEfficiency = routes.length
    ? Math.round(routes.reduce((s, r) => s + (r.efficiency || 0), 0) / routes.length)
    : 0;

  // --- Fuel savings (litres) ---
  const fuelSaved = optimization.fuelSaved ?? 0;
  const distanceSaved = optimization.distanceSaved ?? 0;
  const timeSavedMin = (optimization.timeSaved ?? 0) / 60;

  // --- Delivery efficiency / on-time ---
  const completed = deliveries.filter((d) => d.status === 'completed' || d.status === 'delivered').length;
  const total = deliveries.length;
  const deliveryEfficiency = total ? Math.round((completed / total) * 100) : 0;

  // --- Driver utilization ---
  const active = workforce.busyDrivers ?? drivers.filter((d) => d.status === 'on_trip' || d.status === 'in_progress').length;
  const driverUtilization = (workforce.busyDrivers ?? active) / Math.max(1, drivers.length) * 100;

  // --- Driver performance average ---
  const perfAvg = drivers.length
    ? drivers.reduce((s, d) => s + computeDriverPerformance(d).score, 0) / drivers.length
    : 0;

  // --- AI Optimization Score (0..100 heuristic) ---
  const optimizationScore = Math.round(
    clamp(routeEfficiency * 0.3 + perfAvg * 0.3 + deliveryEfficiency * 0.2 + (100 - driverUtilization) * 0.2, 0, 100)
  );

  // --- Company performance ---
  const companyPerformance = Math.round((routeEfficiency + deliveryEfficiency + perfAvg) / 3);

  // Build recommendations list.
  if (routeEfficiency < 80) {
    recommendations.push({
      id: 'rec_route',
      type: 'efficiency',
      impact: INSIGHT_IMPACT.HIGH,
      title: 'Improve Route Efficiency',
      description: `Average route efficiency is ${routeEfficiency}%. Re-ordering stops could reduce distance and time.`,
      action: 'Re-optimize all routes',
      rationale: `Current average efficiency ${routeEfficiency}% is below the 80% target.`,
    });
  }
  if (driverUtilization < 60) {
    recommendations.push({
      id: 'rec_util',
      type: 'optimization',
      impact: INSIGHT_IMPACT.MEDIUM,
      title: 'Improve Fleet Utilization',
      description: `Driver utilization is ${Math.round(driverUtilization)}%. Rebalance deliveries to keep more drivers productive.`,
      action: 'Run task scheduler',
      rationale: `Only ${Math.round(driverUtilization)}% of drivers are actively utilized.`,
    });
  }
  if (fuelSaved > 0) {
    recommendations.push({
      id: 'rec_fuel',
      type: 'cost',
      impact: INSIGHT_IMPACT.MEDIUM,
      title: 'Fuel Savings Opportunity',
      description: `AI optimization saved ${fuelSaved.toFixed(1)} L and ${distanceSaved.toFixed(1)} km this cycle.`,
      action: 'View savings breakdown',
      rationale: `Optimized routing reduced fuel consumption by ${fuelSaved.toFixed(1)} L.`,
    });
  }
  if (deliveryEfficiency < 90) {
    recommendations.push({
      id: 'rec_late',
      type: 'prediction',
      impact: INSIGHT_IMPACT.HIGH,
      title: 'Address On-Time Performance',
      description: `${deliveryEfficiency}% of deliveries completed on time. Consider proactive rerouting for at-risk stops.`,
      action: 'Review predictive alerts',
      rationale: `On-time completion is ${deliveryEfficiency}%, below the 90% target.`,
    });
  }
  if (vehicleHealth?.dueMaintenance > 0) {
    recommendations.push({
      id: 'rec_maint',
      type: 'forecast',
      impact: INSIGHT_IMPACT.MEDIUM,
      title: 'Schedule Vehicle Maintenance',
      description: `${vehicleHealth.dueMaintenance} vehicle(s) are due for maintenance.`,
      action: 'Review fleet health',
      rationale: `${vehicleHealth.dueMaintenance} vehicles exceed the 180-day maintenance window.`,
    });
  }

  return {
    recommendations,
    metrics: {
      routeEfficiency,
      fuelSaved,
      distanceSaved,
      timeSavedMin,
      deliveryEfficiency,
      driverUtilization: Math.round(clamp(driverUtilization, 0, 100)),
      optimizationScore,
      companyPerformance,
      avgDriverPerformance: Math.round(perfAvg),
    },
    generatedAt: new Date().toISOString(),
  };
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export default {
  generateInsights,
};
