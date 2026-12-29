/**
 * RouteMind AI — Progressive Web App Service Worker
 * Features:
 * - App Shell Pre-caching
 * - Multi-tiered Caching (Cache-First, Stale-While-Revalidate, Network-First)
 * - Offline Fallback & Map Tiles Caching (for offline route inspection)
 * - Web Push Notifications & Rich Notification Click Handling
 * - Background Sync for Offline Action Replay
 */

const SW_VERSION = 'routemind-v1.0.0';
const STATIC_CACHE = `routemind-static-${SW_VERSION}`;
const RUNTIME_CACHE = `routemind-runtime-${SW_VERSION}`;
const FONTS_CACHE = `routemind-fonts-${SW_VERSION}`;
const TILES_CACHE = `routemind-tiles-${SW_VERSION}`;
const MAX_TILE_ENTRIES = 150;

// Core assets to pre-cache on install
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/badge-72x72.png',
  '/icons/apple-touch-icon.png'
];

/**
 * Trim cache to maximum allowed entries (LRU-style)
 */
async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      for (let i = 0; i < keys.length - maxEntries; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch (err) {
    // Non-fatal
  }
}

// -------------------------------------------------------------
// INSTALL EVENT
// -------------------------------------------------------------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      try {
        await cache.addAll(PRECACHE_ASSETS);
      } catch (err) {
        console.warn('[SW] Pre-caching partial failure, proceeding:', err);
      }
    }).then(() => self.skipWaiting())
  );
});

// -------------------------------------------------------------
// ACTIVATE EVENT — Clean old caches & claim clients
// -------------------------------------------------------------
self.addEventListener('activate', (event) => {
  const currentCaches = [STATIC_CACHE, RUNTIME_CACHE, FONTS_CACHE, TILES_CACHE];
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!currentCaches.includes(key)) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(() => self.clients.claim())
  );
});

// -------------------------------------------------------------
// FETCH EVENT — Intelligent Caching Strategies
// -------------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip non-GET requests and browser extensions
  if (request.method !== 'GET' || url.protocol.startsWith('chrome-extension')) {
    return;
  }

  // Skip Vite HMR / dev server internal requests
  if (
    url.pathname.includes('@vite') ||
    url.pathname.includes('@fs') ||
    url.pathname.includes('node_modules') ||
    url.search.includes('t=') ||
    url.pathname.endsWith('.jsx') ||
    url.pathname.endsWith('.tsx')
  ) {
    return;
  }

  // 1. Navigation requests: Network-first, fallback to cached index.html or offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cachedNavigate = await caches.match(request);
          if (cachedNavigate) return cachedNavigate;
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          const cachedOffline = await caches.match('/offline.html');
          if (cachedOffline) return cachedOffline;
          return new Response('Network Offline', { status: 503, statusText: 'Offline' });
        })
    );
    return;
  }

  // 2. OpenStreetMap / Carto Map Tiles: Cache-First with LRU limit
  if (
    url.hostname.includes('tile.openstreetmap.org') ||
    url.hostname.includes('cartocdn.com') ||
    url.hostname.includes('stadiamaps.com')
  ) {
    event.respondWith(
      caches.open(TILES_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.status === 200) {
            cache.put(request, response.clone());
            trimCache(TILES_CACHE, MAX_TILE_ENTRIES);
          }
          return response;
        } catch (err) {
          return cached || new Response('', { status: 404 });
        }
      })
    );
    return;
  }

  // 3. Google Fonts (CSS & WOFF2): Stale-While-Revalidate
  if (
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // 4. Static assets (JS, CSS, SVGs, PNGs from Vite build /assets/)
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        }).catch(() => {
          if (request.destination === 'image') {
            return caches.match('/icons/icon-192x192.png');
          }
          // Do not mask network failure with empty 404 for JS modules
          return fetch(request);
        });
      })
    );
    return;
  }

  // 5. Default: Network-First with Cache Fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        return cached || new Response('Offline resource unavailable', { status: 503 });
      })
  );
});

// -------------------------------------------------------------
// PUSH NOTIFICATIONS
// -------------------------------------------------------------
self.addEventListener('push', (event) => {
  let data = {
    title: 'RouteMind AI',
    body: 'New route dispatch or order update received.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: '/' },
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
      if (parsed.notification) {
        data.title = parsed.notification.title || data.title;
        data.body = parsed.notification.body || data.body;
      }
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icons/icon-192x192.png',
    badge: data.badge || '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: data.data || { url: '/' },
    actions: [
      { action: 'open_route', title: 'View Route' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    tag: data.tag || 'routemind-notification',
    renotify: true,
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// -------------------------------------------------------------
// NOTIFICATION CLICK
// -------------------------------------------------------------
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if available
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // Or open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});

// -------------------------------------------------------------
// BACKGROUND SYNC
// -------------------------------------------------------------
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-offline-actions') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: 'REPLAY_OFFLINE_SYNC',
            timestamp: Date.now(),
          });
        });
      })
    );
  }
});

// -------------------------------------------------------------
// MESSAGE LISTENER
// -------------------------------------------------------------
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
