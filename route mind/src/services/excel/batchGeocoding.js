/**
 * Batch Geocoding Pipeline for Excel Delivery Locations.
 *
 * Resolves addresses to coordinates using Google Maps Geocoding with concurrency pooling,
 * rate limiting, and real-time progress callbacks.
 */
import { geocode } from '../maps/geocoding';

/**
 * Batch geocode an array of location rows.
 * @param {Array<object>} rows - parsed row objects
 * @param {Function} [onProgress] - callback({ current, total, percentage, activeRow })
 * @param {number} [concurrency=3]
 * @returns {Promise<{geocodedRows: Array<object>, failedCount: number}>}
 */
export async function batchGeocodeLocations(rows = [], onProgress = null, concurrency = 3) {
  if (!rows || rows.length === 0) {
    return { geocodedRows: [], failedCount: 0 };
  }

  const results = [...rows];
  const pendingIndices = [];

  // Identify rows that need geocoding
  results.forEach((row, idx) => {
    if (!row.lat || !row.lng || !row.location) {
      if (row.address) {
        pendingIndices.push(idx);
      }
    }
  });

  const totalToGeocode = pendingIndices.length;
  let completedCount = 0;
  let failedCount = 0;

  if (totalToGeocode === 0) {
    onProgress?.({ current: 0, total: 0, percentage: 100 });
    return { geocodedRows: results, failedCount: 0 };
  }

  // Worker pool for concurrency control
  let currentIndex = 0;

  async function worker() {
    while (currentIndex < pendingIndices.length) {
      const targetIdx = pendingIndices[currentIndex++];
      const targetRow = results[targetIdx];

      try {
        const coords = await geocode(targetRow.address);
        if (coords && coords.lat != null && coords.lng != null) {
          results[targetIdx] = {
            ...targetRow,
            lat: coords.lat,
            lng: coords.lng,
            location: { lat: coords.lat, lng: coords.lng },
            geocoded: true,
            status: 'ready',
          };
        } else {
          failedCount++;
          results[targetIdx] = {
            ...targetRow,
            geocoded: false,
            status: 'geocoding_failed',
            validationErrors: [...(targetRow.validationErrors || []), 'Geocoding failed for this address'],
          };
        }
      } catch (err) {
        failedCount++;
        results[targetIdx] = {
          ...targetRow,
          geocoded: false,
          status: 'geocoding_failed',
          validationErrors: [...(targetRow.validationErrors || []), 'Geocoding network error'],
        };
      }

      completedCount++;
      onProgress?.({
        current: completedCount,
        total: totalToGeocode,
        percentage: Math.round((completedCount / totalToGeocode) * 100),
        activeRow: targetRow,
      });

      // Small delay between requests to respect Google Geocoding QPS
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }

  // Launch parallel workers
  const workerCount = Math.min(concurrency, pendingIndices.length);
  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);

  return {
    geocodedRows: results,
    failedCount,
  };
}

export default batchGeocodeLocations;
