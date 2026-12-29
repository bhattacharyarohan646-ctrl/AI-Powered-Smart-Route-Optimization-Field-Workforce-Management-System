import { useState, useEffect, useRef } from 'react';
import { subscribeTrackedDriver } from '../services/tracking/service';
import { GEOFENCE } from '../constants/gps';
import { createGeofenceMonitor } from '../services/tracking/geofence';

/**
 * Subscribe to a driver's live position (own or another driver's).
 * Also runs geofence detection against optional zones.
 *
 * @param {string|null} driverId
 * @param {object} [options]
 * @param {Array<object>} [options.zones] - geofence zones
 * @param {Function} [options.onGeofenceEvent]
 * @returns {{ position, isLoading, geofenceEvents }}
 */
export function useLivePosition(driverId, options = {}) {
  const { zones, onGeofenceEvent, enabled = true } = options;
  const [position, setPosition] = useState(null);
  const [isLoading, setIsLoading] = useState(!driverId ? false : true);
  const [geofenceEvents, setGeofenceEvents] = useState([]);
  const onEventRef = useRef(onGeofenceEvent);

  useEffect(() => {
    onEventRef.current = onGeofenceEvent;
  }, [onGeofenceEvent]);

  useEffect(() => {
    if (!enabled || !driverId) {
      setPosition(null);
      setIsLoading(false);
      return () => {};
    }
    setIsLoading(true);
    const unsub = subscribeTrackedDriver(driverId, (pos) => {
      setPosition(pos);
      setIsLoading(false);
      if (pos && zones?.length) {
        const monitor = createGeofenceMonitor(zones, (ev) => {
          setGeofenceEvents((prev) => [ev, ...prev].slice(0, 10));
          onEventRef.current?.(ev);
        });
        const events = monitor.updatePosition(pos);
        if (events.length) {
          setGeofenceEvents((prev) => [...events.reverse(), ...prev].slice(0, 10));
        }
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverId, enabled]);

  return { position, isLoading, geofenceEvents };
}

export default useLivePosition;
