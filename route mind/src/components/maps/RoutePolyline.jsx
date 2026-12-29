import { useEffect, useRef } from 'react';
import { getDrivingRoute } from '../../services/maps/directions';

/**
 * Enterprise Google Maps Road Route Polyline.
 * Calculates actual road navigation trajectory via Google Directions and renders it on the map.
 */
export default function RoutePolyline({
  map,
  maps,
  path = [],
  color = '#2563EB',
  zIndex = 10,
  autoFit = true,
  onRouteCalculated,
}) {
  const polyRef = useRef(null);

  useEffect(() => {
    if (!map || !maps || !path || path.length < 2) return;

    let active = true;
    const origin = path[0];
    const destination = path[path.length - 1];
    const waypoints = path.slice(1, path.length - 1);

    const renderPolyline = (coords) => {
      if (!active) return;
      if (polyRef.current) polyRef.current.setMap(null);

      const latLngList = coords.map((c) => new maps.LatLng(c.lat, c.lng));
      const poly = new maps.Polyline({
        map,
        path: latLngList,
        strokeColor: color,
        strokeOpacity: 0.9,
        strokeWeight: 5,
        zIndex,
      });

      polyRef.current = poly;

      if (autoFit && latLngList.length > 0) {
        const bounds = new maps.LatLngBounds();
        latLngList.forEach((pt) => bounds.extend(pt));
        map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
      }
    };

    // Calculate real road directions via Directions API
    getDrivingRoute(origin, destination, { waypoints })
      .then((res) => {
        if (!active) return;
        if (res?.route?.length) {
          renderPolyline(res.route);
          onRouteCalculated?.(res);
        } else {
          renderPolyline(path);
        }
      })
      .catch(() => {
        if (active) renderPolyline(path);
      });

    return () => {
      active = false;
      if (polyRef.current) {
        polyRef.current.setMap(null);
        polyRef.current = null;
      }
    };
  }, [map, maps, path, color, zIndex, autoFit, onRouteCalculated]);

  return null;
}
