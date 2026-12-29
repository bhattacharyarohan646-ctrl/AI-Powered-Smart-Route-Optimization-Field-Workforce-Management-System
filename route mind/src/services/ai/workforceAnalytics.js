/**
 * Workforce Analytics Engine.
 *
 * Aggregates driver operational data into business-ready analytics:
 *
 *   - Most efficient driver
 *   - Fastest driver
 *   - Most deliveries completed
 *   - Average completion time
 *   - Idle drivers
 *   - Busy drivers
 *   - Daily / Weekly / Monthly productivity
 *
 * It consumes @see computeDriverPerformance results and raw driver/metrics
 * records. Every aggregate is derived transparently from the raw data.
 */

import { computeDriverPerformance } from './driverPerformance';
import { STATUS } from '../../constants/status';

/**
 * Compute a snapshot of workforce analytics.
 * @param {object} context
 * @param {Array<object>} context.drivers - driver records
 * @param {Array<object>} [context.routes] - route/assignment records
 * @param {Array<object>} [context.attendance] - attendance records
 * @param {object} [options]
 * @returns {object}
 */
export function computeWorkforceAnalytics({ drivers = [], routes = [], attendance = [] } = {}, options = {}) {
  // Performance scoring for every driver (transparent).
  const scored = drivers.map((d) => computeDriverPerformance(d, options));

  // --- Productivity buckets (daily / weekly / monthly) ---
  const buckets = {
    today: sumBy(drivers, driver => driver.metrics?.todayDeliveries ?? driver.deliveriesToday ?? 0),
    daily: sumBy(drivers, driver => driver.metrics?.dailyDeliveries ?? driver.deliveriesToday ?? 0),
    weekly: sumBy(drivers, driver => driver.metrics?.weeklyDeliveries ?? driver.deliveriesWeek ?? 0),
    monthly: sumBy(drivers, driver => driver.metrics?.monthlyDeliveries ?? driver.deliveriesMonth ?? 0),
    avgCompletionMin: round(avg(drivers.map(d => d.metrics?.avgCompletionMin ?? d.avgCompletionMinutes ?? 0).filter((n) => n > 0))),
  };

  // --- Status classification ---
  const active = drivers.filter((d) => d.status === STATUS.AVAILABLE || d.status === STATUS.ON_TRIP || d.status === STATUS.IN_PROGRESS);
  const busy = drivers.filter((d) => d.status === STATUS.ON_TRIP || d.status === STATUS.IN_PROGRESS);
  const idle = drivers.filter((d) => d.status === STATUS.AVAILABLE || d.status === STATUS.OFFLINE);

// --- Leaderboard ---
  const fastest = bestBy(drivers, (d) => -1 * (d.metrics?.avgCompletionMin ?? d.avgCompletionMinutes ?? 9999));
  const mostDeliveries = bestBy(drivers, (d) => d.metrics?.completedDeliveries ?? d.deliveriesCompleted ?? 0);
  const mostEfficient = bestBy(scored, (s) => s.score);

  const avgCompletionTime = bucketAvg(drivers, (d) => d.metrics?.avgCompletionMin ?? d.avgCompletionMinutes ?? 0);

  // Build a per-driver productivity row for downstream UI/export.
  const productivityRows = drivers.map((d) => {
    const perf = computeDriverPerformance(d, options);
    return {
      driverId: d.id,
      driverName: d.name,
      status: d.status,
      score: perf.score,
      grade: perf.grade,
      today: d.metrics?.todayDeliveries ?? d.deliveriesToday ?? 0,
      weekly: d.metrics?.weeklyDeliveries ?? d.deliveriesWeek ?? 0,
      monthly: d.metrics?.monthlyDeliveries ?? d.deliveriesMonth ?? 0,
      avgCompletionMin: round(d.metrics?.avgCompletionMin ?? d.avgCompletionMinutes ?? 0),
      onTimeRate: perf.factors.onTimeRate,
      rating: perf.factors.rating,
    };
  });

  const result = {
    driverCount: drivers.length,
    activeDrivers: active.length,
    busyDrivers: busy.length,
    idleDrivers: idle.length,
    offlineDrivers: drivers.filter((d) => d.status === STATUS.OFFLINE).length,
    productivity: buckets,
    avgCompletionTime,
    leaders: {
      fastest: fastest ? { id: fastest.id, name: fastest.name, value: round(fastest.metrics?.avgCompletionMin ?? fastest.avgCompletionMinutes ?? 0) } : null,
      mostDeliveries: mostDeliveries ? { id: mostDeliveries.id, name: mostDeliveries.name, value: mostDeliveries.metrics?.completedDeliveries ?? mostDeliveries.deliveriesCompleted ?? 0 } : null,
      mostEfficient: mostEfficient ? { id: mostEfficient.driverId, name: mostEfficient.driverName, value: round(mostEfficient.score) } : null,
    },
    productivityRows,
    attendanceSummary: summarizeAttendance(attendance),
    routeLoad: summarizeRoutes(routes),
    generatedAt: new Date().toISOString(),
  };

  return result;
}

// --- helpers ---
const round = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : 0);
const sumBy = (arr, fn) => (arr || []).reduce((s, x) => s + (Number(fn(x)) || 0), 0);
const avg = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0);
const bucketAvg = (drivers, fn) => {
  const vals = drivers.map(fn).filter((n) => n > 0);
  return round(avg(vals));
};
const bestBy = (arr, fn) => {
  if (!arr || !arr.length) return null;
  return arr.reduce((best, x) => (fn(x) > fn(best) ? x : best), arr[0]);
};

function summarizeAttendance(attendance = []) {
  const total = attendance.length;
  const present = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
  const absent = attendance.filter((a) => a.status === 'absent').length;
  const late = attendance.filter((a) => a.status === 'late').length;
  return {
    total,
    present,
    absent,
    late,
    rate: total ? round((present / total) * 100) : 0,
  };
}

function summarizeRoutes(routes = []) {
  const active = routes.filter((r) => r.status === 'in_progress' || r.status === 'pending').length;
  const completed = routes.filter((r) => r.status === 'completed').length;
  const delayed = routes.filter((r) => r.status === 'delayed').length;
  return {
    total: routes.length,
    active,
    completed,
    delayed,
  };
}

export default {
  computeWorkforceAnalytics,
};
