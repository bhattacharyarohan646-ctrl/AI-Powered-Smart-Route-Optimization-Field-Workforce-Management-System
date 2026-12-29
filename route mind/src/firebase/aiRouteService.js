/**
 * RouteMind AI — Enterprise AI Route Service Layer.
 *
 * Bridges the existing AI optimization engine with Firestore persistence:
 *   - Persist optimized routes to `routes` and `ai_route_history`
 *   - Load saved routes for replay
 *   - Record AI decisions for auditability
 *   - Subscribe to route updates in real time
 */
import { where, orderBy, limit } from 'firebase/firestore';
import { COLLECTIONS, QUERY_LIMITS } from '../constants/firebase';
import { firestoreService } from './firestoreService';
import { createAuditedDocument } from './schema';
import { optimizationService } from '../services';

/**
 * Run the AI optimization engine and persist the result.
 *
 * @param {object} input - { stops, warehouse, drivers, mode, options }
 * @param {object} [meta] - { createdBy, routeName }
 * @returns {Promise<object>} { route, history, decision }
 */
export async function optimizeAndSaveRoute(input, meta = {}) {
  const result = optimizationService.optimize(input);

  if (!result.success) {
    throw new Error(result.error || 'Route optimization failed.');
  }

  const routePayload = createAuditedDocument({
    name: meta.routeName || `Route ${new Date().toLocaleDateString()}`,
    stops: result.stops || result.route || [],
    waypoints: result.waypoints || [],
    polyline: result.polyline || null,
    totalDistance: result.totalDistance || result.metrics?.totalDistance || 0,
    totalDuration: result.totalDuration || result.metrics?.totalDuration || 0,
    optimizedOrder: result.optimizedOrder || [],
    etas: result.etas || [],
    metrics: result.metrics || {},
    solver: result.solver || 'default',
    input,
  }, { status: 'active', createdBy: meta.createdBy });

  const route = await firestoreService.create(COLLECTIONS.ROUTES, routePayload);

  // Persist AI decision history for auditability.
  const historyPayload = createAuditedDocument({
    routeId: route.id,
    input,
    output: result,
    engine: 'routemind-ai-optimizer-v1',
    decision: 'optimize',
  }, { status: 'completed', createdBy: meta.createdBy });

  const history = await firestoreService.create(COLLECTIONS.AI_ROUTE_HISTORY, historyPayload);

  return { route, history, decision: result };
}

/**
 * Load a saved route by ID.
 * @param {string} routeId
 * @returns {Promise<object|null>}
 */
export async function getSavedRoute(routeId) {
  return firestoreService.getById(COLLECTIONS.ROUTES, routeId);
}

/**
 * List saved routes (paginated).
 * @param {object} [options]
 * @param {number} [options.pageSize]
 * @param {object} [options.cursor]
 * @returns {Promise<{items: Array<object>, cursor: object|null, hasMore: boolean}>}
 */
export async function listSavedRoutes({ pageSize = QUERY_LIMITS.DEFAULT_PAGE_SIZE, cursor } = {}) {
  return firestoreService.getPage(COLLECTIONS.ROUTES, {
    constraints: [where('isDeleted', '==', false), orderBy('updatedAt', 'desc')],
    pageSize,
    cursor,
  });
}

/**
 * List AI route history (audit trail).
 * @param {object} [options]
 * @param {number} [options.pageSize]
 * @param {object} [options.cursor]
 * @returns {Promise<{items: Array<object>, cursor: object|null, hasMore: boolean}>}
 */
export async function listAIHistory({ pageSize = QUERY_LIMITS.DEFAULT_PAGE_SIZE, cursor } = {}) {
  return firestoreService.getPage(COLLECTIONS.AI_ROUTE_HISTORY, {
    constraints: [where('isDeleted', '==', false), orderBy('createdAt', 'desc')],
    pageSize,
    cursor,
  });
}

/**
 * Subscribe to a driver's assigned routes in real time.
 * @param {string} driverId
 * @param {Function} onData
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeDriverRoutes(driverId, onData, onError) {
  return firestoreService.subscribeQuery(
    COLLECTIONS.ROUTES,
    [
      where('driverId', '==', driverId),
      where('isDeleted', '==', false),
      orderBy('updatedAt', 'desc'),
      limit(QUERY_LIMITS.DEFAULT_PAGE_SIZE),
    ],
    onData,
    onError
  );
}

/**
 * Subscribe to a single route in real time.
 * @param {string} routeId
 * @param {Function} onData
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeRoute(routeId, onData, onError) {
  return firestoreService.subscribeDoc(COLLECTIONS.ROUTES, routeId, onData, onError);
}

/**
 * Update a route's status (e.g. assigned, in_transit, completed).
 * @param {string} routeId
 * @param {string} status
 * @param {object} [extra]
 */
export async function updateRouteStatus(routeId, status, extra = {}) {
  return firestoreService.update(COLLECTIONS.ROUTES, routeId, { status, ...extra });
}

export const aiRouteService = {
  optimizeAndSaveRoute,
  getSavedRoute,
  listSavedRoutes,
  listAIHistory,
  subscribeDriverRoutes,
  subscribeRoute,
  updateRouteStatus,
};

export default aiRouteService;