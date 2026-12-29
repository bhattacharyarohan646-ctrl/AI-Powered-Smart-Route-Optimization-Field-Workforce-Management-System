/**
 * RouteMind Push Notification Manager
 * Integrates Web Push API, Service Worker Notifications, and permission state.
 */

export async function checkNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestPushPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    console.warn('[PushManager] Permission request error:', err);
    return 'denied';
  }
}

/**
 * Display a native system notification via Service Worker registration
 */
export async function showLocalNotification(title, options = {}) {
  const defaultOptions = {
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: { url: window.location.pathname },
    ...options,
  };

  if (typeof window === 'undefined' || !('Notification' in window)) return false;

  if (Notification.permission === 'granted') {
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, defaultOptions);
        return true;
      } catch (e) {
        // Fallback to window Notification
        new Notification(title, defaultOptions);
        return true;
      }
    } else {
      new Notification(title, defaultOptions);
      return true;
    }
  } else if (Notification.permission !== 'denied') {
    const perm = await requestPushPermission();
    if (perm === 'granted') {
      return showLocalNotification(title, options);
    }
  }
  return false;
}

/**
 * Trigger a test RouteMind dispatch alert
 */
export async function testPushNotification(scenario = 'dispatch') {
  const scenarios = {
    dispatch: {
      title: '🚚 RouteMind Dispatch Alert',
      body: 'Optimal Route #402 ready: 14 stops sequenced. Projected fuel savings: 18%.',
      data: { url: '/driver/routes' },
    },
    traffic: {
      title: '⚠️ AI Reroute Recommendation',
      body: 'Heavy congestion detected on Highway 101. Recalculating 12 min faster alternate route.',
      data: { url: '/driver/live-gps' },
    },
    sos: {
      title: '🚨 Emergency Dispatch Broadcast',
      body: 'Driver reported roadside assistance required at Sector 4. Nearest support alerted.',
      data: { url: '/admin/emergency' },
    },
  };

  const alertData = scenarios[scenario] || scenarios.dispatch;
  return showLocalNotification(alertData.title, {
    body: alertData.body,
    tag: `routemind-${scenario}-${Date.now()}`,
    data: alertData.data,
  });
}
