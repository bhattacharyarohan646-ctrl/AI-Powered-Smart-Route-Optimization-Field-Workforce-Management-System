/**
 * Google Maps Directions services.
 *
 * Wraps the DirectionsService to compute real road driving routes and turn-by-turn steps.
 * Includes LRU/memory caching to minimize Directions API quota usage.
 */
import { loadGoogleMaps } from './loader';
import { haversineDistance } from '../optimization/geoUtils';

const directionsCache = new Map();

function getCacheKey(origin, destination, waypoints = []) {
  const o = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}`;
  const d = `${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
  const w = (waypoints || []).map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
  return `${o}->${w}->${d}`;
}

/**
 * Compute a driving route between two points via the Google Directions API.
 * @param {{lat:number,lng:number}} origin
 * @param {{lat:number,lng:number}} destination
 * @param {object} [options]
 * @param {Array<{lat:number,lng:number}>} [options.waypoints] - intermediate stops
 * @param {boolean} [options.traffic] - request live traffic-aware ETA
 * @param {string} [options.mode] - DRIVING|WALKING|BICYCLING
 * @returns {Promise<{route:Array<{lat:number,lng:number}>, distanceKm:number, durationS:number, durationTrafficS:number, steps:Array<string>, source:string}|null>}
 */
export async function getDrivingRoute(origin, destination, options = {}) {
  if (!origin || !destination) return null;
  const cacheKey = getCacheKey(origin, destination, options.waypoints);
  if (directionsCache.has(cacheKey)) {
    return directionsCache.get(cacheKey);
  }

  const maps = await loadGoogleMaps();
  if (!maps) {
    // Standard haversine fallback with realistic road detour multiplier (1.25x)
    const directKm = haversineDistance(origin, destination);
    const roadKm = directKm * 1.25;
    const durationS = Math.round((roadKm / 35) * 3600); // 35 km/h urban speed
    const fallback = {
      route: [origin, ...(options.waypoints || []), destination],
      distanceKm: Number(roadKm.toFixed(2)),
      durationS,
      durationTrafficS: Math.round(durationS * 1.15),
      steps: ['Proceed along the planned road trajectory to destination'],
      source: 'haversine_approximation',
    };
    directionsCache.set(cacheKey, fallback);
    return fallback;
  }

  const service = new maps.DirectionsService();
  const waypoints = (options.waypoints || []).slice(0, 23).map((w) => ({
    location: new maps.LatLng(w.lat, w.lng),
    stopover: true,
  }));

  const request = {
    origin: new maps.LatLng(origin.lat, origin.lng),
    destination: new maps.LatLng(destination.lat, destination.lng),
    travelMode: maps.TravelMode[options.mode || 'DRIVING'],
    waypoints,
    optimizeWaypoints: false, // Maintain RouteMind AI's optimized TSP stop order
    drivingOptions: {
      departureTime: new Date(),
      trafficModel: maps.TrafficModel.BEST_GUESS,
    },
    unitSystem: maps.UnitSystem.METRIC,
  };

  return new Promise((resolve) => {
    service.route(request, (result, status) => {
      if (status !== maps.DirectionsStatus.OK || !result?.routes?.[0]) {
        // Fallback
        const dist = haversineDistance(origin, destination) * 1.25;
        const dur = Math.round((dist / 35) * 3600);
        const fb = {
          route: [origin, ...(options.waypoints || []), destination],
          distanceKm: Number(dist.toFixed(2)),
          durationS: dur,
          durationTrafficS: Math.round(dur * 1.15),
          steps: [],
          source: 'directions_fallback',
        };
        resolve(fb);
        return;
      }

      const activeRoute = result.routes[0];
      let totalDistanceM = 0;
      let totalDurationS = 0;
      let totalTrafficDurationS = 0;
      const steps = [];

      (activeRoute.legs || []).forEach((leg) => {
        totalDistanceM += leg.distance?.value || 0;
        totalDurationS += leg.duration?.value || 0;
        totalTrafficDurationS += leg.duration_in_traffic?.value || leg.duration?.value || 0;
        (leg.steps || []).forEach((s) => {
          if (s.instructions) steps.push(s.instructions.replace(/<[^>]*>?/gm, ''));
        });
      });

      const routePoints = (activeRoute.overview_path || []).map((p) => ({
        lat: p.lat(),
        lng: p.lng(),
      }));

      const out = {
        route: routePoints,
        distanceKm: Number((totalDistanceM / 1000).toFixed(2)),
        durationS: totalDurationS,
        durationTrafficS: totalTrafficDurationS || totalDurationS,
        steps,
        summary: activeRoute.summary,
        source: 'google_maps',
      };

      directionsCache.set(cacheKey, out);
      resolve(out);
    });
  });
}

/**
 * Decode an encoded Google polyline string into an array of {lat,lng}.
 * @param {string} encoded
 * @returns {Array<{lat:number,lng:number}>}
 */
export function decodePolyline(encoded) {
  if (!encoded) return [];
  const points = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

export default getDrivingRoute;
