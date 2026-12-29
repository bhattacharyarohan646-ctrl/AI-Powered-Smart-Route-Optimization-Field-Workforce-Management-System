import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, MarkerF } from '@react-google-maps/api';
import { MapPin, Wifi, WifiOff, AlertTriangle, Loader2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import useOnline from '../../hooks/useOnline';
import { useBroadcastLocation } from '../../hooks';
import Badge from '../../components/ui/Badge';

// Google Maps API key from environment
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// Map container style — fills the parent Card
const MAP_CONTAINER_STYLE = {
  width: '100%',
  height: '100%',
  borderRadius: '1rem',
};

// Default center (Gurugram) before GPS is available
const DEFAULT_CENTER = { lat: 28.4744, lng: 77.0732 };

// Map options for a clean, professional look
const MAP_OPTIONS = {
  zoomControl: true,
  mapTypeControl: true,
  streetViewControl: false,
  fullscreenControl: true,
  mapTypeControlOptions: {
    position: typeof window !== 'undefined' && window.google?.maps?.ControlPosition?.TOP_RIGHT,
  },
};

// Mock data for a salesman's route target
const mockTarget = {
  name: 'Apex Retailers',
  lat: 28.4595,
  lng: 77.0266,
};

/**
 * Salesman Live GPS Tracking — uses the real Google Maps JavaScript API
 * with live browser geolocation.
 */
export default function SalesmanLiveGPS() {
  const { user } = useAuth();
  const isOnline = useOnline();
  const [error, setError] = useState(null);

  // ─── Google Maps loader ───────────────────────────────────────
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  // ─── Direct browser GPS ──────────────────────────────────────
  const [gpsPosition, setGpsPosition] = useState(null);
  const watchRef = useRef(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }

    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speed: pos.coords.speed != null ? pos.coords.speed * 3.6 : 0, // m/s → km/h
          heading: pos.coords.heading,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        });
        setError(null);
      },
      (err) => {
        console.warn('Geolocation Error:', err.message);
        if (err.code === 1) {
          setError('Location permission is required for Live GPS tracking.');
        } else if (err.code === 2) {
          setError('GPS signal unavailable. Please check your device location settings.');
        } else if (err.code === 3) {
          setError('GPS request timed out. Retrying…');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
    );

    return () => {
      if (watchRef.current != null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
    };
  }, []);

  // ─── Firebase broadcast / subscribe ──────────────────────────
  useBroadcastLocation({
    driverId: user?.uid,
    target: mockTarget, // In a real scenario, this would be the next customer's location
    meta: { role: 'salesman', name: user?.name },
    enabled: isOnline,
    onError: (err) => console.warn('GPS Broadcast Error:', err),
  });
  // Primary data source is the direct browser GPS for immediate feedback.
  const position = gpsPosition;

  const mapCenter = position
    ? { lat: position.lat, lng: position.lng }
    : DEFAULT_CENTER;

  // ─── Map ref for programmatic pan ────────────────────────────
  const mapRef = useRef(null);
  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  // Re-center when position changes
  useEffect(() => {
    if (mapRef.current && position) {
      mapRef.current.panTo({ lat: position.lat, lng: position.lng });
    }
  }, [position]);

  // ─── Render ──────────────────────────────────────────────────
  const renderMap = () => {
    // API key missing
    if (!GOOGLE_MAPS_API_KEY) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center p-8">
          <AlertTriangle className="text-amber-500" size={40} />
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Google Maps API Key Required
          </h3>
          <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
            Set <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">VITE_GOOGLE_MAPS_API_KEY</code> in
            your <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">.env</code> file
            and restart the dev server.
          </p>
        </div>
      );
    }

    // Loading
    if (!isLoaded) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-primary" size={36} />
          <p className="text-sm font-medium text-slate-500">Loading Google Maps…</p>
        </div>
      );
    }

    // Load error
    if (loadError) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center p-8">
          <AlertTriangle className="text-red-500" size={40} />
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Google Maps Failed to Load
          </h3>
          <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
            {loadError.message || 'Check your API key and network connection.'}
          </p>
        </div>
      );
    }

    // Real Google Map
    return (
      <GoogleMap
        mapContainerStyle={MAP_CONTAINER_STYLE}
        center={mapCenter}
        zoom={15}
        options={MAP_OPTIONS}
        onLoad={onMapLoad}
      >
        {/* Current location marker */}
        {position && (
          <MarkerF
            position={{ lat: Number(position.lat), lng: Number(position.lng) }}
            title={user?.name || 'Your Location'}
            icon={{
              path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
              fillColor: '#3B82F6',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
              scale: 1.8,
              anchor: typeof window !== 'undefined' && window.google?.maps
                ? new window.google.maps.Point(12, 22)
                : undefined,
            }}
          />
        )}

        {/* Target / destination marker */}
        {mockTarget && (
          <MarkerF
            position={{ lat: mockTarget.lat, lng: mockTarget.lng }}
            title={mockTarget.name}
            icon={{
              path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
              fillColor: '#F59E0B',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
              scale: 1.6,
              anchor: typeof window !== 'undefined' && window.google?.maps
                ? new window.google.maps.Point(12, 22)
                : undefined,
            }}
          />
        )}
      </GoogleMap>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live GPS Tracking"
        subtitle="Track your current location and assigned routes in real-time"
        actions={
          <div className="flex items-center gap-4">
            <Badge color={isOnline ? 'success' : 'danger'} className="gap-2">
              {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
            <Badge color={position ? 'primary' : 'secondary'} className="gap-2">
              <MapPin size={14} />
              {position ? 'GPS Active' : 'Awaiting GPS…'}
            </Badge>
          </div>
        }
      />

      {/* ── Google Map ── */}
      <Card className="h-[60vh] overflow-hidden p-0">
        {renderMap()}
      </Card>

      {/* ── Current Status ── */}
      <Card>
        <h3 className="font-display text-lg font-bold">Current Status</h3>

        {error && (
          <p className="mt-2 flex items-center gap-2 text-sm text-red-500">
            <AlertTriangle size={14} />
            {error}
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Latitude</p>
            <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
              {position?.lat != null ? position.lat.toFixed(6) : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Longitude</p>
            <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
              {position?.lng != null ? position.lng.toFixed(6) : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Speed</p>
            <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
              {position?.speed != null ? Math.round(position.speed) : 0} km/h
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Accuracy</p>
            <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
              {position?.accuracy != null ? `±${Math.round(position.accuracy)}m` : 'N/A'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}