/**
 * RouteMind Offline Mutation Manager & Background Sync
 * Uses IndexedDB to safely store actions performed while offline,
 * and automatically drains/replays them when connectivity is restored.
 */

const DB_NAME = 'routemind-offline-db';
const DB_VERSION = 1;
const STORE_NAME = 'offline_queue';

// IndexedDB Helper
function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB not supported'));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Queue an action to be executed when back online
 * @param {Object} action - { type, endpoint, payload, description }
 */
export async function enqueueOfflineAction({ type, endpoint = '', payload = {}, description = '' }) {
  try {
    const db = await openDB();
    const item = {
      id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type,
      endpoint,
      payload,
      description: description || `Offline ${type}`,
      createdAt: new Date().toISOString(),
      retryCount: 0,
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = () => reject(req.error);
    });

    // Notify UI
    window.dispatchEvent(new CustomEvent('offline-queue-updated', { detail: { action: 'enqueue', item } }));

    // Request Service Worker Background Sync if available
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.sync.register('sync-offline-actions');
      } catch (e) {
        // Background sync not allowed or failed, will rely on online event
      }
    }

    return item;
  } catch (err) {
    console.warn('[OfflineSync] Failed to enqueue:', err);
    return null;
  }
}

/**
 * Get all queued offline actions
 */
export async function getOfflineQueue() {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    return [];
  }
}

/**
 * Remove an item from the queue after successful replay
 */
export async function dequeueOfflineAction(id) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    window.dispatchEvent(new CustomEvent('offline-queue-updated', { detail: { action: 'dequeue', id } }));
  } catch (err) {
    // Non-fatal
  }
}

/**
 * Process and replay all queued offline actions
 */
export async function processOfflineQueue() {
  if (!navigator.onLine) {
    return { processed: 0, failed: 0 };
  }

  const queue = await getOfflineQueue();
  if (queue.length === 0) return { processed: 0, failed: 0 };

  console.log(`[OfflineSync] Syncing ${queue.length} pending offline actions...`);
  let processed = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      // Replay custom handlers or mock/real API calls
      console.log(`[OfflineSync] Replaying action: ${item.type}`, item.payload);
      
      // Simulate/call appropriate endpoint or Firestore
      if (item.endpoint && item.payload) {
        // Example fetch call if endpoint is provided
        try {
          await fetch(item.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item.payload),
          });
        } catch (netErr) {
          // If network error, leave in queue
          failed++;
          continue;
        }
      }

      await dequeueOfflineAction(item.id);
      processed++;
    } catch (e) {
      failed++;
      console.error(`[OfflineSync] Failed to process ${item.id}:`, e);
    }
  }

  if (processed > 0) {
    window.dispatchEvent(new CustomEvent('offline-sync-completed', {
      detail: { processed, remaining: failed }
    }));
  }

  return { processed, failed };
}

// Auto-sync listener on reconnection
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.log('[OfflineSync] Internet connection detected, triggering auto-sync...');
    setTimeout(processOfflineQueue, 1500);
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'REPLAY_OFFLINE_SYNC') {
        processOfflineQueue();
      }
    });
  }
}
