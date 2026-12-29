/**
 * Service Worker Registration & Lifecycle Controller
 */

let registrationInstance = null;

export async function registerServiceWorker({ onUpdate, onSuccess } = {}) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    registrationInstance = registration;

    // Check if an update is found
    registration.addEventListener('updatefound', () => {
      const installingWorker = registration.installing;
      if (!installingWorker) return;

      installingWorker.addEventListener('statechange', () => {
        if (installingWorker.state === 'installed') {
          if (navigator.serviceWorker.controller) {
            // New content is available; please refresh.
            console.log('[PWA] New content is available; please refresh.');
            if (onUpdate) onUpdate(registration);
            window.dispatchEvent(new CustomEvent('pwa-update-available', { detail: registration }));
          } else {
            // Content is cached for offline use.
            console.log('[PWA] Content is cached for offline use.');
            if (onSuccess) onSuccess(registration);
            window.dispatchEvent(new CustomEvent('pwa-ready'));
          }
        }
      });
    });

    // Check for updates periodically (every 1 hour)
    setInterval(() => {
      registration.update().catch(() => {});
    }, 60 * 60 * 1000);

    // Reload once when the new service worker takes control
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });

    return registration;
  } catch (error) {
    console.warn('[PWA] Service Worker registration failed:', error);
    return null;
  }
}

export function getServiceWorkerRegistration() {
  return registrationInstance;
}

export function applyServiceWorkerUpdate() {
  if (!registrationInstance || !registrationInstance.waiting) {
    return;
  }
  registrationInstance.waiting.postMessage({ type: 'SKIP_WAITING' });
}
