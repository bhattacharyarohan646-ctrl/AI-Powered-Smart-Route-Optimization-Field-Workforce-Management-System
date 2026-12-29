/**
 * RouteMind AI — Firebase Services Barrel Export.
 *
 * Provides a single, clean entry point for all enterprise Firebase services:
 *   - authService      — role-based authentication
 *   - firestoreService — audited CRUD + real-time sync + pagination
 *   - storageService   — organized file uploads
 *   - notificationService — FCM + in-app notifications
 *   - locationService  — live GPS tracking + offline buffering
 *   - analyticsService — dashboard & fleet analytics
 *   - aiRouteService   — AI route persistence
 *   - auditService     — compliance logging
 *   - schema helpers   — audited document builders
 *   - constants        — collection names, roles, statuses
 */
export { default as authService } from './authService';
export { default as firestoreService } from './firestoreService';
export { default as storageService } from './storageService';
export { default as notificationService } from './notificationService';
export { default as locationService } from './locationService';
export { default as analyticsService } from './analyticsService';
export { default as aiRouteService } from './aiRouteService';
export { default as auditService } from './auditService';

export {
  createAuditedDocument,
  createAuditedUpdate,
  createSoftDeletePayload,
  isValidAuditedDocument,
  sanitizeDocument,
  currentUserId,
} from './schema';

export {
  COLLECTIONS,
  ALL_COLLECTIONS,
  USER_ROLES,
  ALL_ROLES,
  DOCUMENT_STATUS,
  DELIVERY_STATUS,
  TASK_STATUS,
  NOTIFICATION_TYPES,
  STORAGE_PATHS,
  QUERY_LIMITS,
  FCM_TOPICS,
  FIREBASE_ERROR_CODES,
} from '../constants/firebase';

export { isFirebaseConfigured, initFirebase, getFirebaseAuth, getFirestoreDB, getFirebaseStorage } from './config';

export default {
  authService,
  firestoreService,
  storageService,
  notificationService,
  locationService,
  analyticsService,
  aiRouteService,
  auditService,
};