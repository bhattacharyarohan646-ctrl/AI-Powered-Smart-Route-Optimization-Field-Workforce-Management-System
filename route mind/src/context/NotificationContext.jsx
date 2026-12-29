import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { dataService } from '../services';
import { isFirebaseConfigured } from '../firebase/config';
import * as notificationService from '../firebase/notificationService';

const NotificationContext = createContext(null);

/** Stable sort newest-first with id dedupe across merged subscriptions. */
function mergeLatest(lists) {
  const seen = new Set();
  const merged = [];
  lists.flat().forEach((n) => {
    if (!seen.has(n.id)) { seen.add(n.id); merged.push(n); }
  });
  return merged.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const unsubsRef = useRef([]);

  const loadNotifications = useCallback(async (role, uid = null) => {
    setLoading(true);
    // Tear down any previous realtime subscriptions before re-subscribing.
    unsubsRef.current.forEach((u) => { if (typeof u === 'function') u(); }); 
    unsubsRef.current = [];

    if (isFirebaseConfigured && uid) {
      const apply = (...lists) => setNotifications(mergeLatest(lists));
      const subs = [
        notificationService.subscribeUserNotifications(uid, (items) => apply(items), () => setLoading(false)),
      ];
      if (role === 'admin') {
        subs.push(notificationService.subscribeAdminNotifications(
          (items) => setNotifications((prev) => mergeLatest([prev.filter((n) => n.recipientId === uid), items])),
          () => {}
        ));
      }
      unsubsRef.current = subs;
      // Loading resolves on the first snapshot from either stream.
      setTimeout(() => setLoading(false), 2500);
      return;
    }

    // Mock/dev mode — legacy static feed keeps working untouched.
    try {
      const items = await dataService.notifications(role);
      setNotifications(Array.isArray(items) ? items : []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => () => { unsubsRef.current.forEach((u) => { if (typeof u === 'function') u(); }); }, []);

  // Foreground push bridge: FCM messages become in-app notifications too.
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return notificationService.onPushMessage((payload) => {
      const n = payload?.notification || {};
      setNotifications((prev) => [{
        id: `fcm_${Date.now()}`, read: false,
        createdAt: new Date().toISOString(),
        title: n.title || 'RouteMind AI',
        message: n.body || '',
        type: 'alert',
      }, ...prev]);
    });
  }, []);

  const markAsRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (isFirebaseConfigured && !String(id).startsWith('fcm_')) {
      notificationService.markNotificationRead(id).catch(() => {});
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      prev.filter((n) => !n.read && !String(n.id).startsWith('fcm_'))
        .forEach((n) => notificationService.markNotificationRead(n.id).catch(() => {}));
      return prev.map((n) => ({ ...n, read: true }));
    });
  }, []);

  const addNotification = useCallback((notification) => {
    setNotifications((prev) => [
      { id: `notif_${Date.now()}`, read: false, createdAt: new Date().toISOString(), ...notification },
      ...prev,
    ]);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications, unreadCount, loading, loadNotifications, markAsRead, markAllAsRead, addNotification,
    }),
    [notifications, unreadCount, loading, loadNotifications, markAsRead, markAllAsRead, addNotification]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
}



