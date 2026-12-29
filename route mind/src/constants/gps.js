/**
 * GPS Tracking & Google Maps constants.
 * Centralized, tunable configuration for the live tracking system.
 */

/**
 * GPS tuning defaults.
 */
export const GPS = {
  // How often the driver broadcasts a location update (ms).
  DEFAULT_INTERVAL_MS: 3000,
  // Minimum distance in meters before a new position is considered a real move.
  MIN_MOVEMENT_M: 8,
  // Maximum accepted accuracy (meters). More blurred fixes are ignored.
  MAX_ACCURACY_M: 40,
  // Simulated movement step per tick (0..1) for mock mode.
  MOCK_STEP: 0.025,
  // Number of history points retained per driver.
  HISTORY_LIMIT: 500,
  // LocalStorage key for the offline GPS buffer.
  OFFLINE_BUFFER_KEY: 'routemind_offline_gps',
};

/**
 * Geofencing defaults.
 */
export const GEOFENCE = {
  // Radius in meters around a customer delivery point.
  CUSTOMER_RADIUS_M: 75,
  // Radius in meters around the warehouse.
  WAREHOUSE_RADIUS_M: 150,
  // Cooldown (ms) before a new enter/exit event for the same zone fires.
  EVENT_COOLDOWN_MS: 15000,
};

/**
 * Route deviation detection defaults.
 */
export const DEVIATION = {
  // Distance off the assigned polyline (km) that triggers a deviation alert.
  THRESHOLD_KM: 2.0,
  // How often deviation is re-checked (ms).
  CHECK_INTERVAL_MS: 15000,
};

/**
 * Traffic-aware routing defaults.
 */
export const TRAFFIC = {
  // % travel-time increase that triggers a reroute suggestion.
  INCREASE_PCT: 15,
  // Base traffic multiplier applied to ETA when no live data.
  BASE_MULTIPLIER: 1.12,
};

/**
 * Driver operational status.
 */
export const DRIVER_STATUS = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  BUSY: 'busy',
  AVAILABLE: 'available',
};

/**
 * Google Maps default view.
 */
export const MAP_DEFAULTS = {
  CENTER: { lat: 30.2502, lng: -97.7502 },
  ZOOM: 12,
  MIN_ZOOM: 3,
  MAX_ZOOM: 20,
};

/**
 * Google Maps map type ids.
 */
export const MAP_TYPES = {
  ROADMAP: 'roadmap',
  SATELLITE: 'satellite',
  HYBRID: 'hybrid',
  TERRAIN: 'terrain',
};

/**
 * Map style markers for dark mode.
 */
export const MAP_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#0F172A' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8b98a8' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#263c3f' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#334155' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#212a37' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#94a3b8' }],
  },
  {
    featureType: 'transit.line',
    elementType: 'geometry',
    stylers: [{ color: '#475569' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#172554' }],
  },
];
