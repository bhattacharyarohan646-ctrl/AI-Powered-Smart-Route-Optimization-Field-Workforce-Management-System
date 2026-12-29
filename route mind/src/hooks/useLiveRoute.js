import { useState, useEffect, useMemo } from 'react';
import { useOptimizationStops, useWarehouse } from './query';
import { useLivePosition } from './useLivePosition';
import { computeNextStopETA } from '../services/optimization/etaEngine';
import { getDrivingRoute } from '../services/maps/directions';
import { isMockMode } from '../constants/app';

/**
 * Compose a live route for a driver: ordered stops, route polyline,
 * and continuously-updated ETA / remaining distance based on live position.
 *
 * @param {object} config
 * @param {string|null} config.driverId
 * @param {Array<object>} [config.stops] - override stops (already optimized)
 * @param {number} [config.completedCount]
 * @returns {{ points, route, liveETA, nextStop, remainingStops, loading }}
 */
export function useLiveRoute({ driverId, stops: overrideStops, completedCount = 0 } = {}) {
  const { data: stopsData } = useOptimizationStops();
  const { data: warehouseData } = useWarehouse();
  const { position } = useLivePosition(driverId);

  const stops = overrideStops && overrideStops.length ? overrideStops : stopsData;
  const warehouse = warehouseData || null;

  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const orderedStops = useMemo(() => {
    if (!stops?.length) return [];
    const depot = warehouse?.location || { lat: 30.2502, lng: -97.7502 };
    const points = [depot, ...stops.map((s) => s.location)];
    return { points, stops };
  }, [stops, warehouse]);

  // Build route polyline (mock: straight segments; live: Directions API).
  useEffect(() => {
    let cancelled = false;
    if (!orderedStops.points || orderedStops.points.length < 2) return;
    setRouteLoading(true);
    const build = async () => {
      if (isMockMode) {
        // Straight-line mock route through all stops.
        const pts = orderedStops.points.map((p) => ({ lat: p.lat, lng: p.lng }));
        setRoute(pts);
        setRouteLoading(false);
        return;
      }
      const result = await getDrivingRoute(
        orderedStops.points[0],
        orderedStops.points[orderedStops.points.length - 1],
        {
          waypoints: orderedStops.points.slice(1, -1),
          traffic: true,
        }
      );
      if (!cancelled && result) {
        setRoute(result.route);
        setRouteLoading(false);
      }
    };
    build();
    return () => {
      cancelled = true;
    };
  }, [orderedStops]);

  // Live ETA to the next pending stop.
  const liveETA = useMemo(() => {
    if (!position) return null;
    const pending = orderedStops.stops?.[completedCount];
    if (!pending?.location) return null;
    return computeNextStopETA(position, pending.location);
  }, [position, orderedStops, completedCount]);

  const nextStop = orderedStops.stops?.[completedCount] || orderedStops.stops?.[0] || null;
  const remainingStops = (orderedStops.stops || []).slice(completedCount);

  return {
    route,
    routeLoading,
    liveETA,
    nextStop,
    remainingStops,
    orderedStops,
    warehouse,
    position,
    loading: routeLoading,
  };
}

export default useLiveRoute;
