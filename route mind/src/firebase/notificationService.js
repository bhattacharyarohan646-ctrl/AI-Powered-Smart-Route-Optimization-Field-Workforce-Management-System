/**
 * RouteMind AI — Notification service (FCM push + Firestore in-app).
 * Fixes the missing module previously imported by firebase/index.js.
 */
import { COLLECTIONS, NOTIFICATION_TYPES, FCM_TOPICS } from '../constants/firebase';
import { firestoreService } from './firestoreService';
import { requestNotificationPermission, onForegroundMessage } from './messaging';
import { where, limit, orderBy } from '../firebase/firestore';

export async function createNotification({ recipientId = null, recipientRole = null, title, message, type = NOTIFICATION_TYPES.SYSTEM, priority = 'normal', data = {} }) {
  return firestoreService.create(COLLECTIONS.NOTIFICATIONS, {
    recipientId, recipientRole, title, message, type, priority, data, read: false,
  });
}

/** Broadcast-style notification to every admin (role-targeted). */
export const notifyAdmins = (payload) =>
  createNotification({ ...payload, recipientId: null, recipientRole: 'admin' });

export const subscribeUserNotifications = (uid, onData, onError) =>
  firestoreService.subscribeQuery(
    COLLECTIONS.NOTIFICATIONS,
    [where('recipientId', '==', uid), orderBy('createdAt', 'desc'), limit(50)],
    onData,
    onError
  );

export const subscribeAdminNotifications = (onData, onError) =>
  firestoreService.subscribeQuery(
    COLLECTIONS.NOTIFICATIONS,
    [where('recipientRole', '==', 'admin'), orderBy('createdAt', 'desc'), limit(50)],
    onData,
    onError
  );

export const markNotificationRead = (id) =>
  firestoreService.update(COLLECTIONS.NOTIFICATIONS, id, { read: true });

export const requestPushPermission = () => requestNotificationPermission();

/** Subscribe to foreground FCM messages; returns unsubscribe. */
export const onPushMessage = (handler) => onForegroundMessage(handler);

export const TOPICS = FCM_TOPICS;

export const notificationService = {
  createNotification, notifyAdmins, subscribeUserNotifications, subscribeAdminNotifications,
  markNotificationRead, requestPushPermission, onPushMessage, TOPICS,
};

export default notificationService;
