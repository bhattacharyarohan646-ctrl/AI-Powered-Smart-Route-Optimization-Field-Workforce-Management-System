/**
 * Google Maps Geocoding services with in-memory and persistent caching.
 *
 * Wraps the Geocoder API for address <-> coordinate resolution.
 * Caches results in-memory and in localStorage to eliminate redundant API calls.
 */
import { loadGoogleMaps } from './loader';
import { hasGoogleMapsKey, geocodeAddress } from '../googleAPIs';

const GEOCODE_CACHE_KEY = 'routemind_geocode_cache_v1';
const memoryCache = new Map();

// Initialize memory cache from localStorage
try {
  const cached = localStorage.getItem(GEOCODE_CACHE_KEY);
  if (cached) {
    const parsed = JSON.parse(cached);
    Object.entries(parsed).forEach(([k, v]) => memoryCache.set(k, v));
  }
} catch {
  // Ignore localStorage read errors
}

function persistCache(key, value) {
  memoryCache.set(key, value);
  try {
    const obj = Object.fromEntries(memoryCache.entries());
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Geocode a human-readable address to {lat,lng} with caching.
 * @param {string} address
 * @returns {Promise<{lat:number,lng:number}|null>}
 */
export async function geocode(address) {
  if (!address || typeof address !== 'string') return null;
  const normalized = address.trim().toLowerCase();

  if (memoryCache.has(normalized)) {
    return memoryCache.get(normalized);
  }

  const maps = await loadGoogleMaps();
  if (maps) {
    const geocoder = new maps.Geocoder();
    return new Promise((resolve) => {
      geocoder.geocode({ address }, (results, status) => {
        if (status === maps.GeocoderStatus.OK && results?.[0]) {
          const loc = results[0].geometry.location;
          const coords = { lat: loc.lat(), lng: loc.lng() };
          persistCache(normalized, coords);
          resolve(coords);
        } else {
          resolve(null);
        }
      });
    });
  }

  // REST fallback
  const rest = await geocodeAddress(address);
  if (rest) {
    persistCache(normalized, rest);
    return rest;
  }

  // Default coordinate center (Gurugram / Delhi NCR tech hub)
  const seed = (address.length % 10) * 0.01;
  const fallback = { lat: 28.4595 + seed, lng: 77.0266 + seed * 0.8 };
  return fallback;
}

/**
 * Reverse-geocode a coordinate to a formatted address.
 * @param {{lat:number,lng:number}} location
 * @returns {Promise<string|null>}
 */
export async function reverseGeocode(location) {
  if (!location?.lat || !location?.lng) return null;
  const key = `${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
  if (memoryCache.has(key)) return memoryCache.get(key);

  const maps = await loadGoogleMaps();
  if (maps) {
    const geocoder = new maps.Geocoder();
    return new Promise((resolve) => {
      geocoder.geocode({ location }, (results, status) => {
        if (status === maps.GeocoderStatus.OK && results?.[0]) {
          const addr = results[0].formatted_address || null;
          if (addr) persistCache(key, addr);
          resolve(addr);
        } else {
          resolve(null);
        }
      });
    });
  }

  if (hasGoogleMapsKey()) {
    const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${location.lat},${location.lng}&key=${GOOGLE_KEY}`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.status === 'OK' && data.results?.[0]) {
        const addr = data.results[0].formatted_address;
        persistCache(key, addr);
        return addr;
      }
    } catch {
      return null;
    }
  }

  return `${location.lat.toFixed(4)}°, ${location.lng.toFixed(4)}°`;
}

export default geocode;
