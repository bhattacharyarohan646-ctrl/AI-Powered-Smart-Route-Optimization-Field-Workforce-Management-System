/**
 * RouteMind AI — Enterprise AI Decision Engine facade.
 *
 * Exposes a single, clean interface over all specialized AI services used to
 * build an autonomous logistics decision engine:
 *
 *   decisionEngine     — orchestrates the full pipeline
 *   driverPerformance  — per-driver scoring engine
 *   workforceAnalytics — fleet analytics & leaderboards
 *   predictiveAlerts   — risk detection with corrective actions
 *   notificationEngine — role-targeted notifications
 *   taskScheduler      — fair workload distribution
 *   vehicleManager     — fleet records + recommendation
 *   reportGenerator    — report builders + CSV/JSON/PDF/Excel export
 *   insights           — dashboard recommendations & optimization score
 *
 * All constants are exposed for configuration.
 */

import { runDecisionEngine } from './decisionEngine';
import { computeDriverPerformance, rankDriversByPerformance, computeFleetPerformanceSummary } from './driverPerformance';

/**
 * Compute a single salesman's performance metrics and score.
 * Salesmen are treated as drivers for performance scoring purposes.
 * @param {object} salesman - salesman record
 * @param {object} [options]
 * @returns {object}
 */
export function computeSalesmanPerformance(salesman = {}, options = {}) {
  return computeDriverPerformance(salesman, options);
}

/**
 * Rank a list of salesmen by performance score (descending).
 * @param {Array<object>} salesmen
 * @param {object} [options]
 * @returns {Array<object>} ranking with rank numbers
 */
export function rankSalesmenByPerformance(salesmen = [], options = {}) {
  return rankDriversByPerformance(salesmen, options);
}
import { computeWorkforceAnalytics } from './workforceAnalytics';
import { evaluateDriverAlerts, evaluateFleetAlerts } from './predictiveAlerts';
import { buildNotification, buildNotifications } from './notificationEngine';
import { scheduleDeliveries } from './taskScheduler';
import { recommendVehicle, fleetHealthSummary } from './vehicleManager';
import { generateReport, exportReport, toCSV, toJSON, exportReportExcelXLS, exportReportPDF } from './reportGenerator';
import { generateInsights } from './insights';
import * as AI_CONSTANTS from './constants';

/**
 * Run the full AI Decision Engine over the provided live fleet state.
 * @param {object} state
 * @param {object} [options]
 * @returns {object} decision snapshot
 */
export function aiDecision(state, options) {
  return runDecisionEngine(state, options);
}

export const AiEngine = {
  decide: runDecisionEngine,
  driverPerformance: {
    compute: computeDriverPerformance,
    rank: rankDriversByPerformance,
    fleetSummary: computeFleetPerformanceSummary,
  },
  salesmanPerformance: {
    compute: computeSalesmanPerformance,
    rank: rankSalesmenByPerformance,
  },
  workforce: {
    analyze: computeWorkforceAnalytics,
  },
  alerts: {
    driver: evaluateDriverAlerts,
    fleet: evaluateFleetAlerts,
  },
  notifications: {
    single: buildNotification,
    batch: buildNotifications,
  },
  scheduler: {
    schedule: scheduleDeliveries,
  },
  vehicles: {
    recommend: recommendVehicle,
    health: fleetHealthSummary,
  },
  reports: {
    generate: generateReport,
    export: exportReport,
    toCSV,
    toJSON,
    exportReportExcelXLS,
    exportReportPDF,
  },
  insights: {
    generate: generateInsights,
  },
};

export * from './constants';

export {
  runDecisionEngine,
  computeDriverPerformance,
  rankDriversByPerformance,
  computeFleetPerformanceSummary,
  computeWorkforceAnalytics,
  evaluateDriverAlerts,
  evaluateFleetAlerts,
  buildNotification,
  buildNotifications,
  scheduleDeliveries,
  recommendVehicle,
  fleetHealthSummary,
  generateReport,
  exportReport,
  toCSV,
  toJSON,
  generateInsights,
};

const AIEngine = {
  decide: runDecisionEngine,
  ...AiEngine,
  constants: AI_CONSTANTS,
};

export default AIEngine;
