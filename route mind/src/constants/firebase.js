/**
 * Firebase schema constants for RouteMind AI.
 * Centralized collection names, field names, and document structure helpers.
 */

export const COLLECTIONS = Object.freeze({
  USERS: 'users',
  SALESMEN: 'salesmen',
  CUSTOMERS: 'customers',
  DELIVERIES: 'deliveries',
  ROUTES: 'routes',
  ROUTE_HISTORY: 'route_history',
  TASKS: 'tasks',
  LIVE_LOCATIONS: 'live_locations',
  ATTENDANCE: 'attendance',
  VEHICLES: 'vehicles',
  NOTIFICATIONS: 'notifications',
  REPORTS: 'reports',
  ANALYTICS: 'analytics',
  SALESMAN_PERFORMANCE: 'salesman_performance',
  AI_ROUTE_HISTORY: 'ai_route_history',
  SETTINGS: 'settings',
  ACTIVITY_LOGS: 'activity_logs',
});

export const ALL_COLLECTIONS = Object.freeze(Object.values(COLLECTIONS));

export const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  SALESMAN: 'salesman',
  CUSTOMER: 'customer',
});

export const ALL_ROLES = Object.freeze(Object.values(USER_ROLES));

export const DOCUMENT_STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  DELETED: 'deleted',
  ASSIGNED: 'assigned',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  FAILED: 'failed',
});

export const DELIVERY_STATUS = Object.freeze({
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  IN_TRANSIT: 'in_transit',
  ARRIVED: 'arrived',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
});

export const TASK_STATUS = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const NOTIFICATION_TYPES = Object.freeze({
  SALESMAN_ASSIGNED: 'salesman_assigned',
  ROUTE_UPDATED: 'route_updated',
  TRAFFIC_ALERT: 'traffic_alert',
  DELIVERY_COMPLETED: 'delivery_completed',
  SALESMAN_ARRIVED: 'salesman_arrived',
  EMERGENCY_ALERT: 'emergency_alert',
  ATTENDANCE_REMINDER: 'attendance_reminder',
  SYSTEM: 'system',
});

export const STORAGE_PATHS = Object.freeze({
  PROFILE_IMAGES: 'profiles',
  CUSTOMER_IMAGES: 'customers',
  PROOF_OF_DELIVERY: 'proofs',
  DOCUMENTS: 'documents',
  VEHICLE_IMAGES: 'vehicles',
  SIGNATURE_IMAGES: 'signatures',
});

export const BASE_DOCUMENT_FIELDS = Object.freeze([
  'createdAt',
  'updatedAt',
  'createdBy',
  'status',
  'isDeleted',
  'version',
]);

export const IMMUTABLE_FIELDS = Object.freeze(['createdAt', 'createdBy']);

export const QUERY_LIMITS = Object.freeze({
  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100,
  LIVE_LOCATION_HISTORY: 50,
  NOTIFICATION_LIMIT: 50,
  ACTIVITY_LOG_LIMIT: 100,
});

export const FCM_TOPICS = Object.freeze({
  ADMIN: 'admin',
  SALESMEN: 'salesmen',
  CUSTOMERS: 'customers',
  ALL: 'all',
});

export const FIREBASE_ERROR_CODES = Object.freeze({
  AUTH_EMAIL_ALREADY_IN_USE: 'auth/email-already-in-use',
  AUTH_INVALID_EMAIL: 'auth/invalid-email',
  AUTH_WEAK_PASSWORD: 'auth/weak-password',
  AUTH_USER_NOT_FOUND: 'auth/user-not-found',
  AUTH_WRONG_PASSWORD: 'auth/wrong-password',
  AUTH_TOO_MANY_REQUESTS: 'auth/too-many-requests',
  AUTH_NETWORK_REQUEST_FAILED: 'auth/network-request-failed',
  AUTH_POPUP_CLOSED: 'auth/popup-closed-by-user',
  AUTH_CANCELLED_POPUP: 'auth/cancelled-popup-request',
  AUTH_INVALID_CREDENTIAL: 'auth/invalid-credential',
  AUTH_OPERATION_NOT_ALLOWED: 'auth/operation-not-allowed',
  AUTH_USER_DISABLED: 'auth/user-disabled',
  AUTH_EXPIRED_ACTION_CODE: 'auth/expired-action-code',
  AUTH_INVALID_ACTION_CODE: 'auth/invalid-action-code',
  PERMISSION_DENIED: 'permission-denied',
  NOT_FOUND: 'not-found',
  ALREADY_EXISTS: 'already-exists',
  UNAVAILABLE: 'unavailable',
  DEADLINE_EXCEEDED: 'deadline-exceeded',
  RESOURCE_EXHAUSTED: 'resource-exhausted',
  UNAUTHENTICATED: 'unauthenticated',
  INTERNAL: 'internal',
  UNKNOWN: 'unknown',
});

export default {
  COLLECTIONS,
  ALL_COLLECTIONS,
  USER_ROLES,
  ALL_ROLES,
  DOCUMENT_STATUS,
  DELIVERY_STATUS,
  TASK_STATUS,
  NOTIFICATION_TYPES,
  STORAGE_PATHS,
  BASE_DOCUMENT_FIELDS,
  IMMUTABLE_FIELDS,
  QUERY_LIMITS,
  FCM_TOPICS,
  FIREBASE_ERROR_CODES,
};