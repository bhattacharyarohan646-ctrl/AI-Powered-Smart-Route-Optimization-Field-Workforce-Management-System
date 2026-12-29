/**
 * Task Scheduler — AI workload balancing.
 *
 * Fairly distributes pending deliveries across available drivers so no single
 * driver is overloaded. Unlike the single-route driver assignment engine
 * (optimization/driverAssignment.js), this engine balances an entire batch of
 * deliveries across the fleet.
 *
 * Scoring considers:
 *   - Current workload (in-progress deliveries)
 *   - Vehicle capacity vs required load
 *   - Working hours remaining
 *   - Driver performance score
 *   - Proximity to pickup
 *   - Delivery priority demand
 *
 * The result is a balanced assignment map with a transparent rationale per
 * delivery.
 */

import { SCHEDULER_WEIGHTS } from './constants';
import { computeDriverPerformance } from './driverPerformance';
import { haversineDistance } from '../../services/optimization/geoUtils';

const clamp01 = (n) => Math.min(1, Math.max(0, n));

/**
 * Score a driver for a single delivery.
 * @param {object} driver
 * @param {object} delivery - { location, weight, priority }
 * @param {object} ctx - { pickupLocation, maxWorkload, maxHours }
 * @returns {number} 0..1
 */
function scoreDriverForDelivery(driver, delivery, ctx) {
  const w = SCHEDULER_WEIGHTS;

  // Workload: fewer current tasks is better.
  const workloadCount = Array.isArray(driver.currentTasks ?? driver.assignedTasks)
    ? (driver.currentTasks ?? driver.assignedTasks).length
    : Number(driver.currentTasks ?? driver.assignedTasks ?? 0);
  const workloadScore = clamp01((ctx.maxWorkload - workloadCount) / Math.max(1, ctx.maxWorkload));

  // Capacity: can the vehicle carry the delivery weight?
  const capacity = driver.vehicleCapacity ?? driver.capacity ?? 1200;
  const required = delivery.weight ?? delivery.load ?? 1;
  const capacityScore = capacity >= required ? 1 : capacity / Math.max(1, required);

  // Working hours left.
  const hoursLeft = driver.workingHoursLeft ?? 8;
  const hoursScore = clamp01(hoursLeft / Math.max(1, ctx.maxHours));

  // Performance score (0..100 -> 0..1).
  const perf = computeDriverPerformance(driver);
  const perfScore = clamp01(perf.score / 100);

  // Proximity to pickup.
  let proximityScore = 0.5;
  if (driver.location && ctx.pickupLocation) {
    const dist = haversineDistance(driver.location, ctx.pickupLocation);
    proximityScore = clamp01(1 - dist / 50); // within 50km is good
  }

  // Priority demand: high-priority deliveries favor high performers.
  const priorityDemand = delivery.priority === 'urgent' || delivery.priority === 'emergency' || delivery.priority === 'vip' ? 1 : 0.5;

  // Availability gating — offline drivers are ineligible.
  if (driver.status === 'offline') return 0;

  const totalWeight =
    w.CURRENT_WORKLOAD +
    w.CAPACITY_UTILIZATION +
    w.WORKING_HOURS_LEFT +
    w.PERFORMANCE_SCORE +
    w.PROXIMITY +
    w.PRIORITY_DEMAND;

  const raw =
    w.CURRENT_WORKLOAD * workloadScore +
    w.CAPACITY_UTILIZATION * capacityScore +
    w.WORKING_HOURS_LEFT * hoursScore +
    w.PERFORMANCE_SCORE * perfScore +
    w.PROXIMITY * proximityScore +
    w.PRIORITY_DEMAND * priorityDemand;

  return raw / totalWeight;
}

/**
 * Balance a batch of deliveries across the fleet.
 * @param {object} input
 * @param {Array<object>} input.deliveries - pending deliveries
 * @param {Array<object>} input.drivers - available drivers
 * @param {{lat:number,lng:number}} [input.pickupLocation] - depot/pickup
 * @param {object} [options]
 * @returns {object} { assignments, workload, rationale, unassigned }
 */
export function scheduleDeliveries({ deliveries = [], drivers = [], pickupLocation }, options = {}) {
  const maxWorkload = options.maxWorkload ?? 5;
  const maxHours = Math.max(...drivers.map((d) => d.workingHoursLeft ?? 8), 8);

  // Track progressive workload per driver.
  const workload = new Map(); // driverId -> count
  const assignments = []; // { delivery, driver, score, rationale }
  const unassigned = [];

  // Sort deliveries by priority (most important first) for fairness priority.
  const sortedDeliveries = [...deliveries].sort((a, b) => {
    const rank = (p) => ({ emergency: 0, urgent: 1, vip: 2, high: 3, medium: 4, low: 5, scheduled: 6, express: 7 }[p] ?? 4);
    return rank(a.priority) - rank(b.priority);
  });

  for (const delivery of sortedDeliveries) {
    let best = null;
    let bestScore = -1;

    for (const driver of drivers) {
      const current = workload.get(driver.id) ?? 0;
      if (current >= maxWorkload) continue; // avoid overloading
      const score = scoreDriverForDelivery(driver, delivery, { pickupLocation, maxWorkload, maxHours });
      if (score > bestScore) {
        bestScore = score;
        best = driver;
      }
    }

    if (best && bestScore > 0) {
      workload.set(best.id, (workload.get(best.id) ?? 0) + 1);
      assignments.push({
        deliveryId: delivery.id,
        deliveryName: delivery.name || delivery.customer || delivery.id,
        priority: delivery.priority,
        weight: delivery.weight ?? delivery.load ?? 1,
        driverId: best.id,
        driverName: best.name,
        score: round(bestScore),
        rationale: `Assigned to ${best.name} (score ${round(bestScore)}): lowest relative workload, adequate capacity, and available working hours.`,
      });
    } else {
      unassigned.push({
        deliveryId: delivery.id,
        deliveryName: delivery.name || delivery.customer || delivery.id,
        reason: 'No eligible driver (offline or at max workload).',
      });
    }
  }

  const loadBalance = Object.fromEntries(
    drivers.map((d) => [d.id, workload.get(d.id) ?? 0])
  );

  return {
    assignments,
    unassigned,
    workload: loadBalance,
    driversAssigned: new Set(assignments.map((a) => a.driverId)).size,
    totalDeliveries: deliveries.length,
    assignedCount: assignments.length,
    fairnessRationale:
      'Deliveries were distributed by weighted score balancing workload, capacity, hours, performance, proximity, and priority.',
    generatedAt: new Date().toISOString(),
  };
}

const round = (n) => Math.round(n * 100) / 100;

export default {
  scheduleDeliveries,
};
