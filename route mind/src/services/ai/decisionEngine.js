/**
 * AI Decision Engine — orchestrator.
 *
 * This is the central controller of the RouteMind AI enterprise layer. It
 * consumes the current live state (drivers, deliveries, routes, attendance,
 * vehicles, traffic telemetry) and produces a single, self-consistent AI
 * decision snapshot that powers every consumer:
 *
 *   1. Driver Performance Score
 *   2. Workforce Analytics
 *   3. Predictive Alerts + corrective actions
 *   4. Automatic Notifications (Admin/Driver/Customer)
 *   5. Task scheduling (fair workload balancing)
 *   6. Vehicle recommendations
 *   7. Insights dashboard metrics & recommendations
 *   8. Report generation
 *
 * The engine COMPOSES specialized services rather than duplicating their
 * logic, keeping the architecture scalable and future-proof (pluggable models
 * can be injected via `options`).
 */

import { computeDriverPerformance, rankDriversByPerformance, computeFleetPerformanceSummary } from './driverPerformance';
import { computeWorkforceAnalytics } from './workforceAnalytics';
import { evaluateFleetAlerts } from './predictiveAlerts';
import { buildNotifications } from './notificationEngine';
import { scheduleDeliveries } from './taskScheduler';
import { recommendVehicle, fleetHealthSummary } from './vehicleManager';
import { generateReport } from './reportGenerator';
import { generateInsights } from './insights';
import { REPORT_TYPES } from './constants';

/**
 * Run the full AI decision pipeline against the current fleet state.
 *
 * @param {object} state
 * @param {Array<object>} [state.drivers] - driver records w/ telemetry & metrics
 * @param {Array<object>} [state.deliveries] - pending/active deliveries
 * @param {Array<object>} [state.routes] - route/assignment records
 * @param {Array<object>} [state.attendance] - attendance records
 * @param {Array<object>} [state.vehicles] - vehicle fleet
 * @param {object} [state.optimization] - analytics from the optimization engine
 * @param {{lat:number,lng:number}} [state.pickupLocation] - depot/pickup location
 * @param {object} [options] - tuning; allows injecting custom model adapters
 * @returns {object} full AI decision snapshot
 */
export function runDecisionEngine(state = {}, options = {}) {
  const {
    drivers = [],
    deliveries = [],
    routes = [],
    attendance = [],
    vehicles = [],
    optimization = {},
    pickupLocation,
  } = state;

  // 1. Driver performance (per driver + fleet summary + ranking).
  const performanceRanking = rankDriversByPerformance(drivers, options.performance);
  const fleetPerformance = computeFleetPerformanceSummary(drivers, options.performance);

  // 2. Workforce analytics.
  const workforce = computeWorkforceAnalytics({ drivers, routes, attendance }, options.workforce);

  // 3. Predictive alerts.
  const fleetAlerts = evaluateFleetAlerts(drivers, options.alerts);

  // 4. Task scheduling (fair distribution across available drivers).
  const schedule = deliveries.length || drivers.length
    ? scheduleDeliveries(
        { deliveries, drivers, pickupLocation },
        options.scheduler
      )
    : { assignments: [], unassigned: [], workload: {}, generatedAt: new Date().toISOString() };

  // 5. Vehicle recommendations.
  const vehicleRecommendations = recommendVehicle(vehicles, options.vehicleRequirement || {}, options.vehicle);
  const vehicleHealth = fleetHealthSummary(vehicles);

  // 6. Insights.
  const insights = generateInsights({
    drivers,
    routes,
    deliveries,
    optimization,
    workforce,
    vehicleHealth,
  }, options.insights);

  // 7. Notifications — generated from the decisions/events this run produced.
  const notificationEvents = buildNotificationEvents({ fleetAlerts, schedule, deliveries, drivers });
  const notifications = buildNotifications(notificationEvents);

  // 8. Reports — a daily and performance report are pre-generated for export.
  const dailyReport = generateReport({
    type: REPORT_TYPES.DAILY,
    context: { deliveries, drivers },
    period: { label: 'Today', start: new Date() },
  });

  const decisions = {
    performance: fleetPerformance,
    performanceRanking,
    workforce,
    alerts: fleetAlerts,
    schedule,
    vehicleRecommendations,
    vehicleHealth,
    insights,
    notifications,
    dailyReport,
    decisionCount: fleetAlerts.alerts.length + schedule.assignments.length + notifications.length,
    generatedAt: new Date().toISOString(),
    engine: 'routemind-ai-decision-engine-v1',
  };

  // Allow consumers to compute additional named reports on demand.
  return {
    ...decisions,
    generateReport: (type, period) => generateReport({
      type,
      context: { deliveries, drivers, routes, attendance, vehicles },
      period: period || {},
    }),
  };
}

/**
 * Build notification events from the decisions produced this run.
 */
function buildNotificationEvents({ fleetAlerts = {}, schedule = {}, deliveries = [], drivers = [] }) {
  const events = [];

  (fleetAlerts.alerts || []).forEach((a) => {
    if (a.type === 'driver_inactive') {
      events.push({ kind: 'ADMIN_DRIVER_INACTIVE', payload: { driverName: a.driverName, minutes: a.data.minutes } });
    } else if (a.type === 'likely_late') {
      events.push({ kind: 'ADMIN_DRIVER_LATE', payload: { driverName: a.driverName, routeCode: '' } });
    } else if (a.type === 'route_deviation') {
      events.push({ kind: 'ADMIN_ROUTE_CHANGED', payload: { routeCode: '' } });
    } else if (a.type === 'vehicle_idle') {
      events.push({ kind: 'ADMIN_DRIVER_OFFLINE', payload: { driverName: a.driverName } });
    }
  });

  (schedule.assignments || []).forEach((a) => {
    events.push({ kind: 'DRIVER_NEW_ASSIGNMENT', payload: { routeCode: a.deliveryId, stopCount: 1, driverName: a.driverName } });
    events.push({ kind: 'CUSTOMER_DRIVER_ASSIGNED', payload: { driverName: a.driverName, orderId: a.deliveryId } });
  });

  deliveries.forEach((d) => {
    if (d.status === 'delivered' || d.status === 'completed') {
      events.push({ kind: 'ADMIN_DELIVERY_COMPLETED', payload: { driverName: d.driverName || '', orderId: d.orderId || d.id } });
      events.push({ kind: 'CUSTOMER_DELIVERY_COMPLETED', payload: { orderId: d.orderId || d.id } });
    }
    if (d.status === 'cancelled') {
      events.push({ kind: 'ADMIN_DELIVERY_CANCELLED', payload: { orderId: d.orderId || d.id } });
    }
  });

  return events;
}

export default {
  runDecisionEngine,
};
