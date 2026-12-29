import { useState, useEffect, useCallback } from 'react';
import { applyServiceWorkerUpdate } from './registerSW';
import { getOfflineQueue, processOfflineQueue } from './offlineSync';
import { checkNotificationPermission, requestPushPermission, testPushNotification } from './pushManager';

let deferredPrompt = null;

export function usePWA() {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState('default');

  // Detect standalone / installed mode
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone ||
      document.referrer.includes('android-app://');
    setIsInstalled(Boolean(isStandalone));

    // Listen for display-mode change
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = (e) => setIsInstalled(e.matches);
    mediaQuery.addEventListener('change', handleDisplayChange);

    return () => mediaQuery.removeEventListener('change', handleDisplayChange);
  }, []);

  // Listen for beforeinstallprompt event
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      deferredPrompt = e;
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      deferredPrompt = null;
      setIsInstallable(false);
      setIsInstalled(true);
      console.log('[PWA] App successfully installed!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Monitor online / offline status
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen for SW update event
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUpdate = () => setUpdateAvailable(true);
    window.addEventListener('pwa-update-available', handleUpdate);

    return () => window.removeEventListener('pwa-update-available', handleUpdate);
  }, []);

  // Track offline sync queue count
  const refreshQueueCount = useCallback(async () => {
    try {
      const queue = await getOfflineQueue();
      setPendingSyncCount(queue.length);
    } catch (e) {
      setPendingSyncCount(0);
    }
  }, []);

  useEffect(() => {
    refreshQueueCount();

    const handleQueueUpdate = () => refreshQueueCount();
    window.addEventListener('offline-queue-updated', handleQueueUpdate);
    window.addEventListener('offline-sync-completed', handleQueueUpdate);

    return () => {
      window.removeEventListener('offline-queue-updated', handleQueueUpdate);
      window.removeEventListener('offline-sync-completed', handleQueueUpdate);
    };
  }, [refreshQueueCount]);

  // Check notification permission
  useEffect(() => {
    checkNotificationPermission().then(setNotificationPermission);
  }, []);

  // Trigger browser install prompt
  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    deferredPrompt = null;
    setIsInstallable(false);
    return choiceResult.outcome === 'accepted';
  }, []);

  // Trigger app update
  const updateApp = useCallback(() => {
    applyServiceWorkerUpdate();
  }, []);

  // Request notifications
  const enableNotifications = useCallback(async () => {
    const res = await requestPushPermission();
    setNotificationPermission(res);
    return res === 'granted';
  }, []);

  // Manual sync
  const triggerSync = useCallback(async () => {
    return processOfflineQueue();
  }, []);

  return {
    isInstallable,
    isInstalled,
    isOffline,
    updateAvailable,
    pendingSyncCount,
    notificationPermission,
    promptInstall,
    updateApp,
    enableNotifications,
    triggerSync,
    testNotification: testPushNotification,
  };
}
