/**
 * Driver Performance Engine.
 *
 * Computes an overall Driver Performance Score (0..100) for every driver from
 * operational metrics:
 *
 *   - On-time deliveries
 *   - Late deliveries
 *   - Average delivery time per stop
 *   - Distance travelled
 *   - Fuel estimation
 *   - Attendance (% shifts attended)
 *   - Customer ratings (0..5)
 *   - Completed tasks
 *   - Cancelled tasks
 *
 * The score is a weighted blend of normalized sub-scores (see constants). Every
 * decision is transparent: the returned object includes a breakdown of each
 * factor and a human-readable rationale.
 */

import {
  PERFORMANCE_WEIGHTS,
} from './constants';

/**
 * Clamp a value to [0,1].
 */
const clamp01 = (n) => (n === Infinity || n === -Infinity || Number.isNaN(n)
  ? 0
  : Math.min(1, Math.max(0, n)));

/**
 * Normalize a value between a low (worst) and high (best) bound to 0..1.
 * @param {number} value
 * @param {number} low
 * @param {number} high
 * @returns {number}
 */
const norm = (value, low, high) => (high - low === 0 ? 0 : clamp01((value - low) / (high - low)));

/**
 * Compute a single driver's performance metrics and score.
 *
 * @param {object} driver - driver record
 * @param {object} [driver.metrics] - rich performance metrics
 * @param {number} [driver.metrics.onTimeDeliveries]
 * @param {number} [driver.metrics.lateDeliveries]
 * @param {number} [driver.metrics.avgDeliveryTimeMin]
 * @param {number} [driver.metrics.distanceKm]
 * @param {number} [driver.metrics.fuelLitres]
 * @param {number} [driver.metrics.shiftsScheduled]
 * @param {number} [driver.metrics.shiftsAttended]
 * @param {number} [driver.metrics.completedTasks]
 * @param {number} [driver.metrics.cancelledTasks]
 * @param {number} [driver.rating]
 * @param {object} [options]
 * @param {object} [options.targets] - baseline targets for normalization
 * @returns {object}
 */
export function computeDriverPerformance(driver = {}, options = {}) {
  const m = driver.metrics || driver.performance || {};
  const targets = {
    targetAvgDeliveryMin: options.targets?.targetAvgDeliveryMin ?? 12,
    targetDistancePerDelivery: options.targets?.targetDistancePerDelivery ?? 5,
    targetFuelPer100: options.targets?.targetFuelPer100 ?? 12.5,
    targetOnTimeRate: options.targets?.targetOnTimeRate ?? 0.95,
    targetAttendanceRate: options.targets?.targetAttendanceRate ?? 0.98,
    targetCompletionRate: options.targets?.targetCompletionRate ?? 0.97,
  };

  // --- Raw inputs with sensible defaults ---
  const onTimeDeliveries = m.onTimeDeliveries ?? m.onTime ?? 0;
  const lateDeliveries = m.lateDeliveries ?? m.late ?? 0;
  const totalDeliveries = onTimeDeliveries + lateDeliveries;
  const completedDeliveries = m.completedDeliveries ?? (m.completedTasks ?? 0);
  const cancelledDeliveries = m.cancelledDeliveries ?? (m.cancelledTasks ?? 0);
  const completedTasks = m.completedTasks ?? completedDeliveries;
  const cancelledTasks = m.cancelledTasks ?? cancelledDeliveries;
  const totalTasks = completedTasks + cancelledTasks;

  const avgDeliveryTime = m.avgDeliveryTimeMin ?? m.avgDeliveryTime ?? 12;
  const distanceKm = m.distanceKm ?? m.distance ?? 0;
  const fuelLitres = m.fuelLitres ?? m.fuel ?? 0;
  const shiftsScheduled = m.shiftsScheduled ?? m.attendanceDays ?? 22;
  const shiftsAttended = m.shiftsAttended ?? Math.round(shiftsScheduled * 0.96);
  const rating = driver.rating ?? m.rating ?? 4.5;

  // --- Derived rates ---
  const onTimeRate = totalDeliveries > 0 ? onTimeDeliveries / totalDeliveries : 0.5;
  const lateRate = totalDeliveries > 0 ? lateDeliveries / totalDeliveries : 0;
  const attendanceRate = shiftsScheduled > 0 ? shiftsAttended / shiftsScheduled : 0.5;
  const completionRate = totalTasks > 0 ? completedTasks / totalTasks : 0.5;
  const cancellationRate = totalTasks > 0 ? cancelledTasks / totalTasks : 0;

  // Deliveries weighted by actual completed count (fallback to totalTasks).
  const effDeliveries = Math.max(1, completedDeliveries || totalTasks || 1);
  const distancePerDelivery = distanceKm / effDeliveries;

  // --- Sub-scores (0..1) ---
  const onTimeScore = clamp01(onTimeRate / targets.targetOnTimeRate);
  // Inverse delivery time: faster is better relative to target.
  const deliveryTimeScore = clamp01(targets.targetAvgDeliveryMin / Math.max(0.1, avgDeliveryTime));
  const distanceScore = clamp01(targets.targetDistancePerDelivery / Math.max(0.1, distancePerDelivery));
  const fuelScore = clamp01(targets.targetFuelPer100 / Math.max(0.1, (fuelLitres / Math.max(0.1, distanceKm)) * 100 || targets.targetFuelPer100));
  const attendanceScore = clamp01(attendanceRate / targets.targetAttendanceRate);
  const ratingScore = clamp01(rating / 5);
  const completionScore = clamp01(completionRate / targets.targetCompletionRate);
  const cancellationPenalty = clamp01(cancellationRate);

  // --- Weighted score (0..100) ---
  const w = PERFORMANCE_WEIGHTS;
  const weighted =
    w.ON_TIME_RATE * onTimeScore +
    w.AVG_DELIVERY_TIME * deliveryTimeScore +
    w.DISTANCE_EFFICIENCY * distanceScore +
    w.FUEL_EFFICIENCY * fuelScore +
    w.ATTENDANCE * attendanceScore +
    w.RATING * ratingScore +
    w.COMPLETION_RATE * completionScore -
    w.CANCELLATION_PENALTY * cancellationPenalty;

  const totalWeight =
    w.ON_TIME_RATE +
    w.AVG_DELIVERY_TIME +
    w.DISTANCE_EFFICIENCY +
    w.FUEL_EFFICIENCY +
    w.ATTENDANCE +
    w.RATING +
    w.COMPLETION_RATE +
    w.CANCELLATION_PENALTY;

  const score = clamp01(weighted / totalWeight) * 100;

  // --- Performance grade ---
  const grade =
    score >= 90 ? 'Excellent'
      : score >= 75 ? 'Good'
        : score >= 60 ? 'Average'
          : score >= 40 ? 'Below Average'
            : 'Poor';

  const factors = {
    onTimeRate: round(onTimeRate * 100),
    lateRate: round(lateRate * 100),
    avgDeliveryTime,
    distanceKm,
    fuelLitres,
    attendanceRate: round(attendanceRate * 100),
    rating,
    completedTasks,
    cancelledTasks,
    completionRate: round(completionRate * 100),
    cancellationRate: round(cancellationRate * 100),
    fuelConsumptionPer100: distanceKm > 0 ? round((fuelLitres / distanceKm) * 100) : 0,
    distancePerDelivery: round(distancePerDelivery),
  };

  return {
    driverId: driver.id,
    driverName: driver.name,
    score: round(score),
    grade,
    factors,
    subScores: {
      onTime: round(onTimeScore * 100),
      deliveryTime: round(deliveryTimeScore * 100),
      distance: round(distanceScore * 100),
      fuel: round(fuelScore * 100),
      attendance: round(attendanceScore * 100),
      rating: round(ratingScore * 100),
      completion: round(completionScore * 100),
    },
    rationale: buildRationale(driver.name, grade, factors, score),
    updatedAt: new Date().toISOString(),
  };
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * Build a transparent human-readable rationale.
 */
function buildRationale(name, grade, f, score) {
  const parts = [];
  if (f.onTimeRate >= 95) parts.push(`strong on-time record (${f.onTimeRate}%)`);
  if (f.onTimeRate <= 80) parts.push(`on-time rate needs improvement (${f.onTimeRate}%)`);
  if (f.rating >= 4.7) parts.push(`excellent customer rating (${f.rating})`);
  if (f.completionRate >= 95) parts.push(`high task completion (${f.completionRate}%)`);
  if (f.cancellationRate > 10) parts.push(`cancellation rate high at ${f.cancellationRate}%`);
  if (f.attendanceRate < 90) parts.push(`attendance below target (${f.attendanceRate}%)`);
  const detail = parts.length ? ` — ${parts.join(', ')}` : '';
  return `${name} scored ${score.toFixed(1)}/100 (${grade}).${detail}`;
}

/**
 * Rank a list of drivers by performance score (descending).
 * @param {Array<object>} drivers
 * @param {object} [options]
 * @returns {Array<object>} ranking with rank numbers
 */
export function rankDriversByPerformance(drivers = [], options = {}) {
  return drivers
    .map((d) => computeDriverPerformance(d, options))
    .sort((a, b) => b.score - a.score)
    .map((entry, i) => ({ ...entry, rank: i + 1 }));
}

/**
 * Compute fleet-level performance aggregates.
 * @param {Array<object>} drivers
 * @param {object} [options]
 * @returns {object}
 */
export function computeFleetPerformanceSummary(drivers = [], options = {}) {
  const scored = drivers.map((d) => computeDriverPerformance(d, options));
  if (!scored.length) {
    return { avgScore: 0, best: null, weakest: null, avgOnTimeRate: 0, driverCount: 0 };
  }
  const avgScore = scored.reduce((s, x) => s + x.score, 0) / scored.length;
  const avgOnTimeRate = scored.reduce((s, x) => s + x.factors.onTimeRate, 0) / scored.length;
  scored.sort((a, b) => b.score - a.score);
  return {
    avgScore: round(avgScore),
    avgOnTimeRate: round(avgOnTimeRate),
    best: scored[0],
    weakest: scored[scored.length - 1],
    driverCount: scored.length,
  };
}

export default {
  computeDriverPerformance,
  rankDriversByPerformance,
  computeFleetPerformanceSummary,
};
