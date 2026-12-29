/**
 * Google Maps API integration layer.
 *
 * Wraps the Google Distance Matrix and Directions services. This module
 * isolates all Google API logic so the rest of the app stays decoupled.
 *
 * In mock mode (no API key), it returns null and the engine falls back to the
 * haversine-based distance matrix. When VITE_GOOGLE_MAPS_API_KEY is set and
 * VITE_APP_MODE=live, real traffic-aware matrices are fetched.
 */

const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

/**
 * Whether a Google Maps API key is configured.
 * @returns {boolean}
 */
export function hasGoogleMapsKey() {
  return Boolean(GOOGLE_KEY);
}

/**
 * Fetch a distance/time matrix from the Google Distance Matrix API.
 * @param {Array<{lat:number,lng:number}>} coordinates - [origin, ...destinations]
 * @param {object} [options]
 * @param {string} [options.mode] - driving|walking|bicycling|transit
 * @param {string} [options.units] - metric|imperial
 * @returns {Promise<{distances:number[][], durations:number[][], source:string}|null>}
 */
export async function getGoogleDistanceMatrix(coordinates = [], options = {}) {
  if (!hasGoogleMapsKey() || !coordinates.length) return null;

  const mode = options.mode || 'driving';
  const units = options.units || 'metric';

  // The Distance Matrix API takes all origins and all destinations.
  const origins = coordinates.map((c) => `${c.lat},${c.lng}`).join('|');
  const destinations = coordinates.map((c) => `${c.lat},${c.lng}`).join('|');

  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(
    origins
  )}&destinations=${encodeURIComponent(
    destinations
  )}&mode=${mode}&units=${units}&key=${GOOGLE_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK' || data.rows?.length !== coordinates.length) {
      return null;
    }

    const n = coordinates.length;
    const distances = Array.from({ length: n }, () => Array(n).fill(0));
    const durations = Array.from({ length: n }, () => Array(n).fill(0));

    data.rows.forEach((row, i) => {
      row.elements.forEach((el, j) => {
        if (el.status === 'OK') {
          distances[i][j] = el.distance?.value ? el.distance.value / 1000 : 0; // km
          durations[i][j] = el.duration?.value ?? 0; // seconds
        }
      });
    });

    return { distances, durations, source: 'google_maps' };
  } catch {
    return null;
  }
}

/**
 * Fetch turn-by-turn directions between two points.
 * @param {{lat:number,lng:number}} origin
 * @param {{lat:number,lng:number}} destination
 * @param {object} [options]
 * @returns {Promise<object|null>}
 */
export async function getDirections(origin, destination, options = {}) {
  if (!hasGoogleMapsKey()) return null;
  const mode = options.mode || 'driving';
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&mode=${mode}&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK') return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Geocode an address to coordinates.
 * @param {string} address
 * @returns {Promise<{lat:number,lng:number}|null>}
 */
export async function geocodeAddress(address) {
  if (!hasGoogleMapsKey() || !address) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
    address
  )}&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK' || !data.results?.length) return null;
    const { lat, lng } = data.results[0].geometry.location;
    return { lat, lng };
  } catch {
    return null;
  }
}
