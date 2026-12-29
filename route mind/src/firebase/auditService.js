/**
 * RouteMind AI — Enterprise Audit Logging Service.
 *
 * Tracks critical business events for compliance and traceability:
 *   - User login / logout
 *   - Driver assignment
 *   - Delivery updates
 *   - Route changes
 *   - Admin actions
 *   - AI decisions
 *
 * All logs are written to the `activity_logs` collection with the
 * enterprise base document structure (createdAt, updatedAt, createdBy,
 * status, isDeleted, version).
 */
import { COLLECTIONS } from '../constants/firebase';
import { firestoreService } from './firestoreService';
import { createAuditedDocument, currentUserId } from './schema';

/**
 * Write an audit log entry.
 *
 * @param {object} input
 * @param {string} input.action - e.g. 'auth.login', 'delivery.updated'
 * @param {string} [input.actorId] - UID of the actor (defaults to current user)
 * @param {object} [input.details] - extra context
 * @param {string} [input.entityType] - e.g. 'delivery', 'route', 'user'
 * @param {string} [input.entityId] - document ID
 * @param {string} [input.severity] - 'info'|'warning'|'error'|'critical'
 * @returns {Promise<object|null>} created log or null on failure
 */
export async function logAudit({ action, actorId = currentUserId(), details = {}, entityType = null, entityId = null, severity = 'info' }) {
  if (!actorId) return null;
  try {
    const payload = createAuditedDocument({
      action,
      actorId,
      details,
      entityType,
      entityId,
      severity,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent?.slice(0, 200) : null,
    }, { createdBy: actorId });
    return await firestoreService.create(COLLECTIONS.ACTIVITY_LOGS, payload);
  } catch (error) {
    console.warn('Audit log write failed:', error);
    return null;
  }
}

/**
 * Convenience builders for common audit events.
 */
export const auditEvents = {
  login: (actorId, details = {}) => logAudit({ action: 'auth.login', actorId, details }),
  logout: (actorId, details = {}) => logAudit({ action: 'auth.logout', actorId, details }),
  register: (actorId, details = {}) => logAudit({ action: 'auth.register', actorId, details }),
  driverAssigned: (actorId, { driverId, routeId, deliveryId }) =>
    logAudit({ action: 'driver.assigned', actorId, entityType: 'driver', entityId: driverId, details: { routeId, deliveryId } }),
  deliveryUpdated: (actorId, { deliveryId, from, to }) =>
    logAudit({ action: 'delivery.updated', actorId, entityType: 'delivery', entityId: deliveryId, details: { from, to } }),
  routeChanged: (actorId, { routeId, reason }) =>
    logAudit({ action: 'route.changed', actorId, entityType: 'route', entityId: routeId, details: { reason } }),
  adminAction: (actorId, { action, entityType, entityId, details = {} }) =>
    logAudit({ action: `admin.${action}`, actorId, entityType, entityId, details }),
  aiDecision: (actorId, { engine, decision, details = {} }) =>
    logAudit({ action: 'ai.decision', actorId, entityType: 'ai', details: { engine, decision, ...details } }),
  error: (actorId, { message, stack, context = {} }) =>
    logAudit({ action: 'app.error', actorId, severity: 'error', details: { message, stack, ...context } }),
};

/**
 * Query audit logs (admin only).
 * @param {object} [options]
 * @param {string} [options.actorId]
 * @param {string} [options.action]
 * @param {number} [options.pageSize]
 * @param {object} [options.cursor]
 * @returns {Promise<{items: Array<object>, cursor: object|null, hasMore: boolean}>}
 */
export async function queryAuditLogs({ actorId, action, pageSize = 50, cursor } = {}) {
  const constraints = [];
  if (actorId) constraints.push({ fieldPath: 'actorId', op: '==', value: actorId });
  if (action) constraints.push({ fieldPath: 'action', op: '==', value: action });
  return firestoreService.getPage(COLLECTIONS.ACTIVITY_LOGS, { constraints, pageSize, cursor });
}

export const auditService = {
  logAudit,
  events: auditEvents,
  queryAuditLogs,
};

export default auditService;