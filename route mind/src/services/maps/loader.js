/**
 * Google Maps JavaScript API loader.
 *
 * Loads the Maps JS API dynamically via a <script> tag using the key from
 * environment variables (never hard-coded). Exposes a singleton Promise so the
 * script is only injected once. In mock mode (no key) it resolves with `null`.
 */
import { hasGoogleMapsKey } from '../googleAPIs';

const API_VERSION = 'weekly';
const LIBRARIES = ['places', 'directions', 'geometry', 'marker'];
const SCRIPT_ID = 'google-maps-script';

let loadPromise = null;

/**
 * Whether the Google Maps JS API is available (loaded).
 * @returns {boolean}
 */
export function isMapsLoaded() {
  return typeof window !== 'undefined' && !!window.google?.maps;
}

/**
 * Load the Google Maps JavaScript API.
 * @param {object} [options]
 * @returns {Promise<typeof window.google.maps|null>} - maps namespace or null in mock mode
 */
export function loadGoogleMaps(options = {}) {
  if (!hasGoogleMapsKey()) {
    // eslint-disable-next-line no-console
    console.info('[RouteMind] Running in mock mode — Google Maps visual disabled.');
    return Promise.resolve(null);
  }

  if (loadPromise) return loadPromise;

  if (isMapsLoaded()) {
    loadPromise = Promise.resolve(window.google.maps);
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&v=${API_VERSION}&libraries=${LIBRARIES.join(
      ','
    )}`;
    script.async = true;
    script.defer = true;

    const onLoad = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error('Google Maps loaded but namespace unavailable.'));
      }
    };
    const onError = (err) => {
      reject(err || new Error('Failed to load Google Maps API.'));
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
    document.head.appendChild(script);
  });

  return loadPromise;
}

/**
 * Reset the cached loader (mainly for tests). Forces a fresh reload next call.
 */
export function resetMapsLoader() {
  loadPromise = null;
  const existing = document.getElementById(SCRIPT_ID);
  if (existing) existing.remove();
}

export default loadGoogleMaps;
