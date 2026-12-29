import { haversineDistance } from '../optimization/geoUtils';
import { validateCoordinatePoints } from './utils';

const matrixCache = new Map();

function buildCacheKey(mode, coords, osrmUrl = '') {
  const coordStr = coords.map((c) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`).join(';');
  return `${mode}|${osrmUrl}|${coordStr}`;
}

export function clearMatrixCache() {
  matrixCache.clear();
}

export function getMatrixCacheSize() {
  return matrixCache.size;
}

/**
 * Build a straight-line Haversine distance matrix (in km). Works offline with no API key.
 * @param {Array<object>} points
 * @returns {number[][]}
 */
export function buildHaversineMatrix(points) {
  const coords = validateCoordinatePoints(points);
  const n = coords.length;
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = haversineDistance(coords[i], coords[j]);
      matrix[i][j] = dist;
      matrix[j][i] = dist;
    }
  }
  return matrix;
}

/**
 * Fetch a road-network distance matrix (in km) from OSRM Table API.
 * @param {Array<object>} points
 * @param {object} [options]
 * @param {string} [options.osrmUrl]
 * @param {number} [options.timeoutMs=5000]
 * @returns {Promise<number[][]>}
 */
export async function buildOSRMMatrix(points, options = {}) {
  const coords = validateCoordinatePoints(points);
  if (coords.length < 2) {
    return coords.map(() => [0]);
  }

  const envUrl =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_OSRM_URL) ||
    (typeof process !== 'undefined' && process.env?.VITE_OSRM_URL) ||
    'https://router.project-osrm.org';
  const baseUrl = String(options.osrmUrl || envUrl).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? 5000;

  const coordParam = coords.map((c) => `${c.lng},${c.lat}`).join(';');
  const url = `${baseUrl}/table/v1/driving/${coordParam}?annotations=distance`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data?.code !== 'Ok' || !Array.isArray(data?.distances)) {
      throw new Error(`OSRM invalid response: ${data?.code || 'unknown'}`);
    }
    const n = coords.length;
    if (data.distances.length !== n) {
      throw new Error('OSRM matrix dimension mismatch');
    }
    return data.distances.map((row, i) =>
      row.map((meters, j) => {
        if (i === j) return 0;
        if (meters === null || !Number.isFinite(meters)) {
          throw new Error('OSRM returned unreachable segment');
        }
        return meters / 1000;
      })
    );
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`OSRM request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Unified distance calculation adapter supporting Haversine (default) and OSRM with automatic fallback + caching.
 * @param {Array<object>} points
 * @param {object} [options]
 * @param {'haversine'|'osrm'} [options.mode='haversine']
 * @param {string} [options.osrmUrl]
 * @param {number} [options.timeoutMs=5000]
 * @param {boolean} [options.skipCache=false]
 * @returns {Promise<{matrix: number[][], method: 'haversine'|'osrm', requestedMethod: string, fallbackUsed: boolean, fallbackReason: string|null, cached: boolean, accuracyNote: string}>}
 */
export async function getDistanceMatrix(points, options = {}) {
  const coords = validateCoordinatePoints(points);
  const requestedMethod = options.mode === 'osrm' ? 'osrm' : 'haversine';
  const cacheKey = buildCacheKey(requestedMethod, coords, options.osrmUrl || '');

  if (!options.skipCache && matrixCache.has(cacheKey)) {
    const cachedEntry = matrixCache.get(cacheKey);
    return { ...cachedEntry, cached: true };
  }

  if (requestedMethod === 'osrm') {
    try {
      const matrix = await buildOSRMMatrix(coords, options);
      const result = {
        matrix,
        method: 'osrm',
        requestedMethod: 'osrm',
        fallbackUsed: false,
        fallbackReason: null,
        cached: false,
        accuracyNote: 'Road-network driving distance via OSRM Table API.',
      };
      matrixCache.set(cacheKey, result);
      return result;
    } catch (err) {
      const matrix = buildHaversineMatrix(coords);
      return {
        matrix,
        method: 'haversine',
        requestedMethod: 'osrm',
        fallbackUsed: true,
        fallbackReason: err?.message || 'OSRM request failed',
        cached: false,
        accuracyNote: 'Straight-line Haversine distance (OSRM fallback; not road-network accurate).',
      };
    }
  }

  const matrix = buildHaversineMatrix(coords);
  const result = {
    matrix,
    method: 'haversine',
    requestedMethod: 'haversine',
    fallbackUsed: false,
    fallbackReason: null,
    cached: false,
    accuracyNote: 'Straight-line Haversine distance (offline, not road-network accurate).',
  };
  matrixCache.set(cacheKey, result);
  return result;
}
