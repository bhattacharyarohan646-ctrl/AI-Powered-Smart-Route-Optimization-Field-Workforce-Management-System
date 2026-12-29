/**
 * Delivery Priority Engine.
 *
 * Influences route optimization so high-priority, urgent, and VIP deliveries
 * are serviced earlier. The engine works by attaching a priority weight to each
 * stop which the objective function turns into a penalty for placing
 * high-priority stops late in the route.
 */

import {
  DELIVERY_PRIORITY,
  DELIVERY_PRIORITY_ORDER,
} from '../../constants/optimization';

/**
 * Default priority applied when a stop has none specified.
 */
export const DEFAULT_PRIORITY = DELIVERY_PRIORITY.MEDIUM;

/**
 * Normalize a stop's priority to a known valid value.
 * @param {object} stop
 * @returns {string}
 */
export function getStopPriority(stop) {
  const p = stop?.priority;
  return DELIVERY_PRIORITY_ORDER[p] !== undefined ? p : DEFAULT_PRIORITY;
}

/**
 * Rank a priority (lower = more important).
 * @param {string} priority
 * @returns {number}
 */
export function priorityRank(priority) {
  return DELIVERY_PRIORITY_ORDER[priority] ?? DELIVERY_PRIORITY_ORDER[DEFAULT_PRIORITY];
}

/**
 * Sort stops by priority (urgent/vip first), preserving input order for ties.
 * @param {Array<object>} stops
 * @returns {Array<object>}
 */
export function sortByPriority(stops) {
  const indexed = (stops || []).map((s, idx) => ({ s, idx }));
  indexed.sort((a, b) => {
    const rankDiff = priorityRank(getStopPriority(a.s)) - priorityRank(getStopPriority(b.s));
    if (rankDiff !== 0) return rankDiff;
    return a.idx - b.idx;
  });
  return indexed.map((x) => x.s);
}

/**
 * Count stops by priority.
 * @param {Array<object>} stops
 * @returns {object} { urgent, vip, high, medium, low }
 */
export function countByPriority(stops) {
  const counts = {
    [DELIVERY_PRIORITY.URGENT]: 0,
    [DELIVERY_PRIORITY.VIP]: 0,
    [DELIVERY_PRIORITY.HIGH]: 0,
    [DELIVERY_PRIORITY.MEDIUM]: 0,
    [DELIVERY_PRIORITY.LOW]: 0,
  };
  for (const s of stops || []) {
    const p = getStopPriority(s);
    if (counts[p] !== undefined) counts[p] += 1;
  }
  return counts;
}

/**
 * Build a priority score map (0..1) used to bias the objective function.
 * Higher score = more important stop.
 * @param {Array<object>} stops
 * @returns {Map<string, number>}
 */
export function buildPriorityScores(stops) {
  const scores = new Map();
  for (const s of stops || []) {
    const rank = priorityRank(getStopPriority(s));
    // Invert rank so urgent(0) => 1.0, low(4) => 0.2
    scores.set(s.id, 1 - rank * 0.2);
  }
  return scores;
}

/**
 * Determine whether a stop should be locked as must-visit-first.
 * @param {object} stop
 * @returns {boolean}
 */
export function isUrgent(stop) {
  return getStopPriority(stop) === DELIVERY_PRIORITY.URGENT;
}

/**
 * Determine whether a stop is a VIP customer.
 * @param {object} stop
 * @returns {boolean}
 */
export function isVip(stop) {
  return getStopPriority(stop) === DELIVERY_PRIORITY.VIP;
}
