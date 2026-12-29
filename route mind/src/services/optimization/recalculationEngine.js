/**
 * Real-time Route Recalculation Engine.
 *
 * Detects events that invalidate the current optimized route and triggers
 * re-optimization. The AI re-optimizes automatically when:
 *
 *   - New delivery assigned
 *   - Delivery cancelled
 *   - Driver skips a stop
 *   - Traffic increases
 *   - Road closed
 *   - Driver deviates from route
 *   - Customer changes address
 */

import { RECALCULATION_TRIGGERS } from '../../constants/optimization';

/**
 * List of triggers that always require immediate re-optimization.
 */
const IMMEDIATE_TRIGGERS = new Set([
  RECALCULATION_TRIGGERS.NEW_DELIVERY,
  RECALCULATION_TRIGGERS.DELIVERY_CANCELLED,
  RECALCULATION_TRIGGERS.ROAD_CLOSED,
  RECALCULATION_TRIGGERS.ADDRESS_CHANGED,
]);

/**
 * Tunable thresholds for continuous (non-immediate) triggers.
 */
const THRESHOLDS = {
  TRAFFIC_INCREASE_PCT: 15, // % travel-time increase to trigger
  DRIVER_DEVIATION_KM: 2.0, // km off-route to trigger
};

/**
 * Decide whether a route should be recalculated given a trigger and context.
 * @param {string} trigger - one of RECALCULATION_TRIGGERS
 * @param {object} [context] - { oldRoute, newRoute, trafficDeltaPct, deviationKm }
 * @param {object} [options]
 * @returns {object} { shouldRecalculate, reason, trigger }
 */
export function shouldRecalculate(trigger, context = {}, options = {}) {
  if (!trigger) {
    return { shouldRecalculate: false, reason: 'No trigger provided' };
  }

  // Immediate triggers always recalculate.
  if (IMMEDIATE_TRIGGERS.has(trigger)) {
    return {
      shouldRecalculate: true,
      reason: `Triggered by: ${trigger}`,
      trigger,
      immediate: true,
    };
  }

  // Driver skipped a stop.
  if (trigger === RECALCULATION_TRIGGERS.DRIVER_SKIPPED_STOP) {
    return {
      shouldRecalculate: true,
      reason: 'Driver skipped a stop — remaining route needs re-optimization',
      trigger,
      immediate: true,
    };
  }

  // Traffic increase.
  if (trigger === RECALCULATION_TRIGGERS.TRAFFIC_INCREASED) {
    const deltaPct = context.trafficDeltaPct ?? 0;
    const threshold = options.trafficThresholdPct ?? THRESHOLDS.TRAFFIC_INCREASE_PCT;
    if (deltaPct >= threshold) {
      return {
        shouldRecalculate: true,
        reason: `Traffic increased by ${deltaPct.toFixed(1)}% (threshold ${threshold}%)`,
        trigger,
        deltaPct,
      };
    }
    return {
      shouldRecalculate: false,
      reason: `Traffic increase (${deltaPct.toFixed(1)}%) below threshold ${threshold}%`,
      trigger,
    };
  }

  // Driver deviation.
  if (trigger === RECALCULATION_TRIGGERS.DRIVER_DEVIATED) {
    const deviationKm = context.deviationKm ?? 0;
    const threshold = options.deviationThresholdKm ?? THRESHOLDS.DRIVER_DEVIATION_KM;
    if (deviationKm >= threshold) {
      return {
        shouldRecalculate: true,
        reason: `Driver deviated ${deviationKm.toFixed(1)} km from route (threshold ${threshold} km)`,
        trigger,
        deviationKm,
      };
    }
    return {
      shouldRecalculate: false,
      reason: `Deviation ${deviationKm.toFixed(1)} km below threshold ${threshold} km`,
      trigger,
    };
  }

  return {
    shouldRecalculate: false,
    reason: `Unknown or non-triggering event: ${trigger}`,
    trigger,
  };
}

/**
 * Convenience wrapper that builds the decision and returns the resolution.
 * @param {string} trigger
 * @param {object} context
 * @param {object} options
 * @returns {object}
 */
export function evaluateRecalculation(trigger, context = {}, options = {}) {
  return shouldRecalculate(trigger, context, options);
}

/**
 * List all supported triggers for UI/documentation.
 * @returns {Array<{key:string,label:string}>}
 */
export function listTriggers() {
  return Object.entries(RECALCULATION_TRIGGERS).map(([key, value]) => ({
    key,
    value,
  }));
}
