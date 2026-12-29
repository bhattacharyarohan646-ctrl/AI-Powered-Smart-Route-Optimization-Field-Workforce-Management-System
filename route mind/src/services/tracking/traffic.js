/**
 * Traffic-aware routing service.
 *
 * Computes traffic-adjusted ETAs and decides when traffic congestion warrants
 * suggesting (or triggering) a reroute. When Google traffic data is available
 * the live duration is used; otherwise a base multiplier is applied.
 */
import { TRAFFIC } from '../../constants/gps';

/**
 * Compute a traffic-adjusted duration from a base duration.
 * @param {number} baseDurationS
 * @param {number} [liveDurationS] - traffic-aware duration from Directions API
 * @param {object} [options]
 * @returns {object} { durationS, multiplier, trafficLevel }
 */
export function computeTrafficAdjustedDuration(baseDurationS, liveDurationS, options = {}) {
  const base = baseDurationS || 0;
  const live = liveDurationS || base;
  const multiplier = base > 0 ? live / base : 1;
  return {
    durationS: live,
    multiplier,
    trafficLevel: trafficLevelOf(multiplier),
  };
}

/**
 * Classify the traffic level from a duration multiplier.
 * @param {number} multiplier - 1 = free flow, >1 = congested
 * @returns {string} light|moderate|heavy|severe
 */
export function trafficLevelOf(multiplier) {
  if (multiplier >= 1.8) return 'severe';
  if (multiplier >= 1.4) return 'heavy';
  if (multiplier >= 1.15) return 'moderate';
  return 'light';
}

/**
 * Decide whether increased traffic should trigger a reroute suggestion.
 * @param {number} baseDurationS
 * @param {number} liveDurationS
 * @param {object} [options]
 * @param {number} [options.increasePct]
 * @returns {object} { shouldReroute, increasePct, reason }
 */
export function shouldSuggestReroute(baseDurationS, liveDurationS, options = {}) {
  const threshold = options.increasePct ?? TRAFFIC.INCREASE_PCT;
  if (!baseDurationS) {
    return { shouldReroute: false, increasePct: 0, reason: 'No baseline duration' };
  }
  const increasePct = ((liveDurationS - baseDurationS) / baseDurationS) * 100;
  const shouldReroute = increasePct >= threshold;
  return {
    shouldReroute,
    increasePct: Math.max(0, increasePct),
    reason: shouldReroute
      ? `Traffic increased by ${increasePct.toFixed(1)}% (threshold ${threshold}%)`
      : `Traffic increase ${increasePct.toFixed(1)}% below threshold ${threshold}%`,
  };
}

/**
 * Apply a base traffic multiplier to an ETA duration when no live data exists.
 * @param {number} durationS
 * @param {number} [multiplier]
 * @returns {number}
 */
export function applyTrafficMultiplier(durationS, multiplier) {
  return Math.round((durationS || 0) * (multiplier ?? TRAFFIC.BASE_MULTIPLIER));
}

export default computeTrafficAdjustedDuration;
