/**
 * Predictive Alerts Engine.
 *
 * Continuously monitors live fleet state and emits actionable alerts with
 * severity levels and corrective-action suggestions:
 *
 *   - Likely late delivery
 *   - Traffic delay
 *   - Driver inactivity
 *   - Vehicle idle too long
 *   - Route deviation
 *   - GPS signal loss
 *   - Long stop duration
 *
 * Every alert carries a `suggestion` (corrective action) so the AI decision
 * layer can act immediately and the admin can review the rationale.
 */

import { ALERT_THRESHOLDS, ALERT_SEVERITY } from './constants';

/**
 * Evaluate one driver's telemetry against alert thresholds.
 * @param {object} driver - driver record with live telemetry
 * @param {object} [options] - override thresholds
 * @returns {Array<object>} alerts for this driver
 */
export function evaluateDriverAlerts(driver = {}, options = {}) {
  const t = { ...ALERT_THRESHOLDS, ...(options.thresholds || {}) };
  const alerts = [];
  const id = driver.id;
  const name = driver.name || 'Driver';

  // Minutes since last position update.
  const lastUpdate = driver.lastUpdate ? (Date.now() - new Date(driver.lastUpdate).getTime()) / 60000 : 0;

  // 1. Driver inactivity (no movement).
  const inactivityMin = driver.inactivityMinutes ?? (driver.lastUpdate ? lastUpdate : 0);
  if (driver.status === 'on_trip' && inactivityMin >= t.INACTIVITY_MINUTES) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'driver_inactive',
      severity: t.INACTIVITY_MINUTES >= 45 ? ALERT_SEVERITY.HIGH : ALERT_SEVERITY.MEDIUM,
      message: `${name} has been inactive for ${Math.round(inactivityMin)} minutes.`,
      suggestion: `Contact ${name} to confirm status or reassign the route.`,
      data: { minutes: Math.round(inactivityMin) },
    }));
  }

  // 2. Vehicle idle too long.
  const idleMin = driver.idleMinutes ?? 0;
  if (idleMin >= t.VEHICLE_IDLE_MINUTES) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'vehicle_idle',
      severity: ALERT_SEVERITY.MEDIUM,
      message: `${name}'s vehicle has been idle for ${Math.round(idleMin)} minutes.`,
      suggestion: 'Check whether the stop is blocked or the driver is awaiting assistance.',
      data: { minutes: Math.round(idleMin) },
    }));
  }

  // 3. GPS signal loss.
  const gpsLossSec = driver.gpsLossSeconds ?? (driver.lastFix ? (Date.now() - new Date(driver.lastFix).getTime()) / 1000 : (driver.lastUpdate ? lastUpdate * 60 : 0));
  if (gpsLossSec >= t.GPS_LOSS_SECONDS) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'gps_signal_loss',
      severity: ALERT_SEVERITY.HIGH,
      message: `GPS signal lost for ${name} (${Math.round(gpsLossSec)}s).`,
      suggestion: 'Prompt the driver to re-enable GPS or check device connectivity.',
      data: { seconds: Math.round(gpsLossSec) },
    }));
  }

  // 4. Route deviation.
  const deviationKm = driver.deviationKm ?? 0;
  if (deviationKm >= t.DEVIATION_KM) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'route_deviation',
      severity: deviationKm >= t.DEVIATION_KM * 2 ? ALERT_SEVERITY.HIGH : ALERT_SEVERITY.MEDIUM,
      message: `${name} deviated ${deviationKm.toFixed(1)} km from the assigned route.`,
      suggestion: 'Recalculate the route or notify the driver to return to the path.',
      data: { km: round(deviationKm) },
    }));
  }

  // 5. Long stop duration.
  const longStopMin = driver.longStopMinutes ?? 0;
  if (longStopMin >= t.LONG_STOP_MINUTES) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'long_stop',
      severity: ALERT_SEVERITY.MEDIUM,
      message: `${name} has been at a stop for ${Math.round(longStopMin)} minutes.`,
      suggestion: 'Check for unloading delays or customer availability issues.',
      data: { minutes: Math.round(longStopMin) },
    }));
  }

  // 6. Likely late delivery.
  if (Number.isFinite(driver.likelyLateMinutes)) {
    const lateMin = driver.likelyLateMinutes;
    if (lateMin >= t.LIKELY_LATE_MINUTES) {
      alerts.push(makeAlert({
        driverId: id,
        driverName: name,
        type: 'likely_late',
        severity: lateMin >= 30 ? ALERT_SEVERITY.HIGH : ALERT_SEVERITY.MEDIUM,
        message: `${name} is likely to be ${Math.round(lateMin)} minutes late.`,
        suggestion: lateMin >= 30
          ? 'Reassign the delivery or notify the customer of the new ETA.'
          : 'Notify the customer of the updated ETA.',
        data: { minutes: Math.round(lateMin) },
      }));
    }
  }

  // 7. Traffic delay.
  if (Number.isFinite(driver.trafficIncreasePct) && driver.trafficIncreasePct >= t.TRAFFIC_INCREASE_PCT) {
    alerts.push(makeAlert({
      driverId: id,
      driverName: name,
      type: 'traffic_delay',
      severity: driver.trafficIncreasePct >= 30 ? ALERT_SEVERITY.HIGH : ALERT_SEVERITY.MEDIUM,
      message: `Traffic on ${name}'s route increased by ${driver.trafficIncreasePct.toFixed(1)}%.`,
      suggestion: 'Trigger dynamic route recalculation to avoid the congestion.',
      data: { pct: round(driver.trafficIncreasePct) },
    }));
  }

  return alerts;
}

/**
 * Evaluate all drivers and aggregate alerts.
 * @param {Array<object>} drivers
 * @param {object} [options]
 * @returns {object} { alerts, bySeverity, criticalCount, totalCount }
 */
export function evaluateFleetAlerts(drivers = [], options = {}) {
  const alerts = (drivers || []).flatMap((d) => evaluateDriverAlerts(d, options));
  const bySeverity = {
    [ALERT_SEVERITY.CRITICAL]: 0,
    [ALERT_SEVERITY.HIGH]: 0,
    [ALERT_SEVERITY.MEDIUM]: 0,
    [ALERT_SEVERITY.LOW]: 0,
  };
  alerts.forEach((a) => { bySeverity[a.severity] = (bySeverity[a.severity] ?? 0) + 1; });
  return {
    alerts,
    bySeverity,
    criticalCount: bySeverity[ALERT_SEVERITY.CRITICAL],
    highCount: bySeverity[ALERT_SEVERITY.HIGH],
    totalCount: alerts.length,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Build a normalized alert object.
 */
function makeAlert({ driverId, driverName, type, severity, message, suggestion, data }) {
  return {
    id: `alrt_${type}_${driverId || 'x'}_${Date.now()}`,
    driverId,
    driverName,
    type,
    severity,
    message,
    suggestion,
    data: data || {},
    createdAt: new Date().toISOString(),
  };
}

const round = (n) => Math.round(n * 100) / 100;

export default {
  evaluateDriverAlerts,
  evaluateFleetAlerts,
};
