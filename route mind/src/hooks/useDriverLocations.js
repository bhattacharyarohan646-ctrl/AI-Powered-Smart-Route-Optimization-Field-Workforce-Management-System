import { useState, useEffect } from 'react';
import { subscribeAllDrivers } from '../services/tracking/service';

/**
 * Subscribe to all drivers' live positions (map of driverId -> position).
 * Used by the admin fleet map.
 *
 * @param {object} [options]
 * @param {boolean} [options.enabled]
 * @returns {{ locations, isLoading, count }}
 */
export function useDriverLocations(options = {}) {
  const { enabled = true } = options;
  const [locations, setLocations] = useState({});
  const [isLoading, setIsLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setLocations({});
      setIsLoading(false);
      return () => {};
    }
    setIsLoading(true);
    const unsub = subscribeAllDrivers((map) => {
      setLocations(map || {});
      setIsLoading(false);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [enabled]);

  const driversWithLocation = Object.values(locations).filter(
    (d) => d && Number.isFinite(d.lat) && Number.isFinite(d.lng)
  );

  return {
    locations,
    driversWithLocation,
    isLoading,
    count: driversWithLocation.length,
  };
}

export default useDriverLocations;
