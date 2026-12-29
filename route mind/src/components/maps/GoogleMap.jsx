import { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Loader2, Navigation, Layers, ShieldAlert } from 'lucide-react';
import { loadGoogleMaps } from '../../services/maps/loader';
import { useTheme } from '../../context/ThemeContext';
import { MAP_DEFAULTS, MAP_TYPES, MAP_DARK_STYLE } from '../../constants/gps';
import MapControls from './MapControls';
import { getCurrentPosition } from '../../services/location/locationService';

/**
 * Enterprise Google Map component.
 *
 * Renders an official Google Map with traffic layer, theme styling,
 * responsive bounds fitting, custom markers, and controls.
 */
export default function GoogleMap({
  center = MAP_DEFAULTS.CENTER,
  zoom = MAP_DEFAULTS.ZOOM,
  height = 400,
  children,
  showControls = true,
  showTraffic = true,
  mapTypeControl = true,
  onMapReady,
  onMapClick,
  className = '',
}) {
  const containerRef = useRef(null);
  const [mapsApi, setMapsApi] = useState(null);
  const [map, setMap] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const { isDark } = useTheme();
  const mapInstanceRef = useRef(null);

  // Load the Maps API.
  useEffect(() => {
    let active = true;
    loadGoogleMaps()
      .then((maps) => {
        if (!active) return;
        if (!maps) {
          setError('Google Maps API key is missing. Set VITE_GOOGLE_MAPS_API_KEY in .env');
          return;
        }
        setMapsApi(maps);
        setLoaded(true);
      })
      .catch((e) => {
        if (!active) return;
        setError(e?.message || 'Unable to load Google Maps JavaScript API');
      });
    return () => {
      active = false;
    };
  }, []);

  // Initialize the map once the API loads and container exists.
  useEffect(() => {
    if (!mapsApi || !containerRef.current || mapInstanceRef.current) return;

    try {
      const instance = new mapsApi.Map(containerRef.current, {
        center: { lat: center?.lat || 28.4595, lng: center?.lng || 77.0266 },
        zoom,
        minZoom: MAP_DEFAULTS.MIN_ZOOM,
        maxZoom: MAP_DEFAULTS.MAX_ZOOM,
        mapTypeControl,
        mapTypeId: MAP_TYPES.ROADMAP,
        zoomControl: true,
        zoomControlOptions: {
          position: mapsApi.ControlPosition.RIGHT_BOTTOM,
        },
        fullscreenControl: false,
        streetViewControl: true,
        streetViewControlOptions: {
          position: mapsApi.ControlPosition.RIGHT_BOTTOM,
        },
        styles: isDark ? MAP_DARK_STYLE : undefined,
        backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
      });

      mapInstanceRef.current = instance;
      setMap(instance);

      if (showTraffic) {
        const trafficLayer = new mapsApi.TrafficLayer();
        trafficLayer.setMap(instance);
        instance.set('trafficLayerInstance', trafficLayer);
      }

      if (onMapClick) {
        instance.addListener('click', (e) => {
          onMapClick({ lat: e.latLng.lat(), lng: e.latLng.lng() });
        });
      }

      onMapReady?.(instance);
    } catch (err) {
      console.warn('Map initialization error', err);
    }
  }, [mapsApi, center, zoom, mapTypeControl, showTraffic, isDark, onMapClick, onMapReady]);

  // Apply dark/light styles reactively.
  useEffect(() => {
    const instance = mapInstanceRef.current;
    if (!instance || !mapsApi) return;
    instance.setOptions({
      styles: isDark ? MAP_DARK_STYLE : undefined,
      backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
    });
  }, [isDark, mapsApi]);

  // Center pan when center prop updates
  useEffect(() => {
    const instance = mapInstanceRef.current;
    if (!instance || !center?.lat || !center?.lng) return;
    instance.panTo({ lat: center.lat, lng: center.lng });
  }, [center?.lat, center?.lng]);

  const handleLocate = useCallback(() => {
    const instance = mapInstanceRef.current;
    if (!instance) return;
    getCurrentPosition().then((pos) => {
      if (pos && pos.lat != null) {
        instance.panTo({ lat: pos.lat, lng: pos.lng });
        instance.setZoom(15);
      }
    });
  }, []);

  const handleFullscreen = useCallback(() => {
    containerRef.current?.requestFullscreen?.().catch(() => {});
  }, []);

  const toggleTraffic = useCallback(() => {
    const instance = mapInstanceRef.current;
    const layer = instance?.get('trafficLayerInstance');
    if (!instance || !layer) return;
    layer.setMap(layer.getMap() ? null : instance);
  }, []);

  if (error || !loaded) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center shadow-soft dark:border-white/10 dark:bg-slate-900 ${className}`}
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
      >
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="relative max-w-md space-y-3">
          {error ? (
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
              <ShieldAlert size={26} />
            </div>
          ) : (
            <Loader2 className="mx-auto animate-spin text-primary" size={32} />
          )}
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {error ? 'Google Maps Configuration' : 'Connecting to Google Maps Platform…'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {error
              ? 'Add your VITE_GOOGLE_MAPS_API_KEY to .env to activate Google Maps JavaScript API with live road traffic.'
              : 'Initializing map viewport and Google Maps layers.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 shadow-soft dark:border-white/10 ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {map && typeof children === 'function' ? children({ map, maps: mapsApi }) : children}
      {showControls && (
        <MapControls
          onLocate={handleLocate}
          onFullscreen={handleFullscreen}
          onTraffic={toggleTraffic}
          hasTraffic={showTraffic && mapsApi}
        />
      )}
    </div>
  );
}
