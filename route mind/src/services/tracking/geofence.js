/**
 * Geofencing engine.
 *
 * Detects when a driver enters or exits a virtual zone (customer delivery
 * point or warehouse). Emits enter/exit events with a cooldown so repeated
 * boundary crossings don't spam notifications.
 */
import { GEOFENCE } from '../../constants/gps';
import { haversineMeters } from '../location/geoHelpers';

/**
 * Evaluate geofence events for a set of zones given a driver position.
 * @param {object} driverPosition - { lat, lng }
 * @param {Array<object>} zones - [{ id, name, type: 'customer'|'warehouse', location:{lat,lng}, radiusM?, status? }]
 * @param {object} [state] - { insideIds: Set, lastEventAt: {zoneId:number} }
 * @param {object} [options]
 * @returns {object} { events: Array, state }
 */
export function detectGeofenceEvents(driverPosition, zones, state, options = {}) {
  const now = Date.now();
  const insideIds = new Set(state?.insideIds || []);
  const lastEventAt = state?.lastEventAt || {};
  const events = [];

  (zones || []).forEach((zone) => {
    if (!zone?.location) return;
    const radius = zone.radiusM ?? GEOFENCE.CUSTOMER_RADIUS_M;
    const distance = haversineMeters(driverPosition, zone.location);
    const isInside = distance <= radius;
    const wasInside = insideIds.has(zone.id);

    if (isInside && !wasInside) {
      // Enter event (with cooldown).
      const last = lastEventAt[zone.id] || 0;
      if (now - last >= (options.cooldownMs ?? GEOFENCE.EVENT_COOLDOWN_MS)) {
        events.push({
          type: 'enter',
          zoneId: zone.id,
          zoneName: zone.name,
          zoneType: zone.type,
          distanceM: Math.round(distance),
          timestamp: new Date().toISOString(),
        });
        lastEventAt[zone.id] = now;
      }
      insideIds.add(zone.id);
    } else if (!isInside && wasInside) {
      const last = lastEventAt[zone.id] || 0;
      if (now - last >= (options.cooldownMs ?? GEOFENCE.EVENT_COOLDOWN_MS)) {
        events.push({
          type: 'exit',
          zoneId: zone.id,
          zoneName: zone.name,
          zoneType: zone.type,
          distanceM: Math.round(distance),
          timestamp: new Date().toISOString(),
        });
        lastEventAt[zone.id] = now;
      }
      insideIds.delete(zone.id);
    }
  });

  return { events, state: { insideIds, lastEventAt } };
}

/**
 * Build a helper to manage geofence state across a live session.
 * @param {Array<object>} zones
 * @param {Function} onEvent - called with each enter/exit event
 * @param {object} [options]
 * @returns {object} { updatePosition, reset }
 */
export function createGeofenceMonitor(zones, onEvent, options = {}) {
  let state = { insideIds: new Set(), lastEventAt: {} };

  return {
    /**
     * Feed a new driver position to check for boundary crossings.
     * @param {{lat:number,lng:number}} position
     * @returns {Array} emitted events
     */
    updatePosition(position) {
      if (!position?.lat || !position?.lng) return [];
      const result = detectGeofenceEvents(position, zones, state, options);
      state = result.state;
      result.events.forEach((ev) => onEvent?.(ev));
      return result.events;
    },
    reset() {
      state = { insideIds: new Set(), lastEventAt: {} };
    },
  };
}

export default detectGeofenceEvents;
