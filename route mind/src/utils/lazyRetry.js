import { lazy } from 'react';

/**
 * Robust lazy loading with automatic retry and chunk-mismatch auto-recovery.
 * Prevents "Failed to fetch dynamically imported module" errors after deployments or temporary network drops.
 *
 * @param {Function} componentImport - e.g. () => import('../pages/admin/Analytics')
 * @returns {React.LazyExoticComponent}
 */
export function lazyRetry(componentImport) {
  return lazy(async () => {
    const pageHasAlreadyBeenRefreshed = JSON.parse(
      window.sessionStorage.getItem('routemind_retry_refresh') || 'false'
    );

    try {
      return await componentImport();
    } catch (error) {
      const isChunkError =
        error?.name === 'ChunkLoadError' ||
        error?.message?.includes('Failed to fetch dynamically imported module') ||
        error?.message?.includes('Importing a module script failed') ||
        error?.message?.includes('dynamically imported module');

      if (isChunkError && !pageHasAlreadyBeenRefreshed) {
        // Mark that we are refreshing once to load the newest build chunks
        window.sessionStorage.setItem('routemind_retry_refresh', 'true');
        window.location.reload();
        return new Promise(() => {}); // Pause until reload
      }

      // Second attempt or non-chunk error
      window.sessionStorage.setItem('routemind_retry_refresh', 'false');
      throw error;
    }
  });
}

export default lazyRetry;
