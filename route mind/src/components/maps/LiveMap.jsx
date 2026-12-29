import { useState, useCallback } from 'react';
import { hasGoogleMapsKey } from '../../services/googleAPIs';
import GoogleMap from './GoogleMap';
import LeafletMap from './LeafletMap';
import Marker from './Marker';
import DriverMarker from './DriverMarker';
import RoutePolyline from './RoutePolyline';

/**
 * Enterprise LiveMap component.
 *
 * Renders official Google Maps with real road routing and live GPS when configured,
 * and high-performance interactive OpenStreetMap / Leaflet with street/dark/satellite views.
 *
 * @param {object} props
 * @param {{lat:number,lng:number}} props.center
 * @param {number|string} [props.height=400]
 * @param {Array<object>} [props.drivers=[]]
 * @param {Array<object>} [props.points=[]]
 * @param {Array<object>} [props.route=[]]
 * @param {boolean} [props.showControls=true]
 * @param {boolean} [props.showTraffic=true]
 * @param {Function} [props.onMarkerClick]
 * @param {Function} [props.onRouteCalculated]
 * @param {string} [props.className='']
 * @param {(ctx:{map,maps})=>React.ReactNode} [props.children]
 */
export default function LiveMap({
  center = { lat: 28.4595, lng: 77.0266 },
  height = 400,
  drivers = [],
  points = [],
  route = [],
  showControls = true,
  showTraffic = true,
  onMarkerClick,
  onRouteCalculated,
  className = '',
  children,
}) {
  const [ctx, setCtx] = useState(null);
  const isGoogle = hasGoogleMapsKey();

  const handleMapReady = useCallback((mapInstance) => {
    if (window.google?.maps) {
      setCtx({ map: mapInstance, maps: window.google.maps });
    }
  }, []);

  if (!isGoogle) {
    return (
      <LeafletMap
        center={center}
        height={height}
        drivers={drivers}
        points={points}
        route={route}
        className={className}
      />
    );
  }

  return (
    <GoogleMap
      center={center}
      height={height}
      showControls={showControls}
      showTraffic={showTraffic}
      onMapReady={handleMapReady}
      className={className}
    >
      {({ map, maps }) => (
        <>
          {/* Real road polyline via Google Directions */}
          {route && route.length >= 2 && (
            <RoutePolyline
              map={map}
              maps={maps}
              path={route}
              onRouteCalculated={onRouteCalculated}
            />
          )}

          {/* Active Drivers */}
          {drivers.map((d, i) => {
            const lat = d.lat ?? d.location?.lat;
            const lng = d.lng ?? d.location?.lng;
            if (lat == null || lng == null) return null;
            return (
              <DriverMarker
                key={d.id || `drv_${i}`}
                map={map}
                maps={maps}
                position={{ lat, lng }}
                heading={d.heading || 0}
                speed={d.speed || 0}
                status={d.status || 'online'}
                name={d.name || 'Driver'}
                currentTask={d.currentTask || d.task}
                onClick={() => onMarkerClick?.({ type: 'driver', data: d })}
              />
            );
          })}

          {/* Waypoints & Stops */}
          {points.map((p, i) => {
            const lat = p.lat ?? p.location?.lat;
            const lng = p.lng ?? p.location?.lng;
            if (lat == null || lng == null) return null;
            return (
              <Marker
                key={p.id || `pt_${i}`}
                map={map}
                maps={maps}
                position={{ lat, lng }}
                type={p.type || 'customer'}
                label={p.label || p.name || p.customer}
                number={p.number || (i + 1)}
                address={p.address}
                eta={p.eta}
                onClick={() => onMarkerClick?.({ type: 'point', data: p })}
              />
            );
          })}

          {/* Custom consumer overlays */}
          {typeof children === 'function' ? children({ map, maps }) : children}
        </>
      )}
    </GoogleMap>
  );
}

export { Marker, DriverMarker, RoutePolyline, GoogleMap, LeafletMap };
