/**
 * Automatic Notification Engine.
 *
 * Generates role-targeted notifications for Admin, Driver, and Customer from
 * events produced by the AI Decision Engine. Uses the template registry in
 * ai/constants.js. Notifications are emitted as plain objects that the
 * NotificationContext / message broker can persist and push.
 *
 * Support matrix (from the project spec):
 *   Admin: driver inactive, driver late, route changed, emergency, delivery
 *          cancelled, delivery completed, driver offline.
 *   Driver: new assignment, route updated, traffic alert, customer unavailable.
 *   Customer: driver assigned, driver started, driver nearby, delivery
 *             completed, ETA changed.
 */

import { NOTIFICATION_TEMPLATES } from './constants';
import { USER_ROLES } from '../../constants/roles';

/**
 * Build a set of notifications for a single event.
 * @param {object} event - event descriptor
 * @param {string} event.kind - event key
 * @param {object} [event.payload] - context object for the template
 * @param {Array<string>} [event.audience] - roles to notify or 'auto'
 * @returns {Array<object>} notifications
 */
export function buildNotification(event = {}) {
  const { kind, payload = {} } = event;
  const template = NOTIFICATION_TEMPLATES[kind];
  if (!template) return [];
  const body = template(payload);

  const audience = resolveAudience(kind, event.audience);
  return audience.map((role) => ({
    id: `notif_${kind}_${Date.now()}`,
    role,
    kind,
    type: body.type || 'info',
    title: body.title,
    message: body.message,
    payload,
    read: false,
    createdAt: new Date().toISOString(),
  }));
}

/**
 * Build many notifications for a batch of events.
 * @param {Array<object>} events
 * @returns {Array<object>}
 */
export function buildNotifications(events = []) {
  return events.flatMap((e) => buildNotification(e));
}

/**
 * Resolve the audience for a notification kind.
 * If `explicit` is provided it wins; otherwise use the built-in defaults.
 */
function resolveAudience(kind, explicit) {
  if (Array.isArray(explicit) && explicit.length) return explicit;
  const defaults = AUDIENCE_MAP[kind];
  return defaults || [USER_ROLES.ADMIN];
}

/**
 * Default audience map per event kind.
 */
const AUDIENCE_MAP = {
  ADMIN_DRIVER_INACTIVE: [USER_ROLES.ADMIN],
  ADMIN_DRIVER_LATE: [USER_ROLES.ADMIN],
  ADMIN_ROUTE_CHANGED: [USER_ROLES.ADMIN],
  ADMIN_EMERGENCY: [USER_ROLES.ADMIN],
  ADMIN_DELIVERY_CANCELLED: [USER_ROLES.ADMIN],
  ADMIN_DELIVERY_COMPLETED: [USER_ROLES.ADMIN],
  ADMIN_DRIVER_OFFLINE: [USER_ROLES.ADMIN],

  DRIVER_NEW_ASSIGNMENT: [USER_ROLES.DRIVER],
  DRIVER_ROUTE_UPDATED: [USER_ROLES.DRIVER],
  DRIVER_TRAFFIC_ALERT: [USER_ROLES.DRIVER],
  DRIVER_CUSTOMER_UNAVAILABLE: [USER_ROLES.DRIVER],

  CUSTOMER_DRIVER_ASSIGNED: [USER_ROLES.CUSTOMER],
  CUSTOMER_DRIVER_STARTED: [USER_ROLES.CUSTOMER],
  CUSTOMER_DRIVER_NEARBY: [USER_ROLES.CUSTOMER],
  CUSTOMER_DELIVERY_COMPLETED: [USER_ROLES.CUSTOMER],
  CUSTOMER_ETA_CHANGED: [USER_ROLES.CUSTOMER],
};

export default {
  buildNotification,
  buildNotifications,
};
