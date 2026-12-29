import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../../context/ThemeContext';
import { Layers, Navigation, ZoomIn, ZoomOut } from 'lucide-react';

// Fix default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createDriverIcon(name = 'Driver', status = 'online') {
  const isBusy = status === 'busy';
  const color = isBusy ? '#2563EB' : '#22C55E';
  return L.divIcon({
    className: 'custom-driver-icon',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:34px;height:34px;">
          <span style="position:absolute;width:34px;height:34px;border-radius:50%;background:${color}44;animation:pulse-ring 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:relative;width:20px;height:20px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
          </span>
        </div>
        <span style="margin-top:2px;background:#0f172a;color:#fff;font-size:10px;font-weight:600;padding:1px 6px;border-radius:6px;box-shadow:0 2px 5px rgba(0,0,0,0.2);white-space:nowrap;">
          ${name}
        </span>
      </div>
    `,
    iconSize: [40, 52],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
  });
}

function createPointIcon(label = '', type = 'customer', number = null) {
  const isWarehouse = type === 'warehouse';
  const bg = isWarehouse ? '#4F46E5' : '#F59E0B';
  return L.divIcon({
    className: 'custom-point-icon',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:${bg};border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.3);color:#fff;font-size:11px;font-weight:bold;">
          ${number !== null ? number : isWarehouse ? '🏭' : '📍'}
        </div>
        ${label ? `<span style="margin-top:2px;background:#fff;color:#1e293b;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,0.15);border:1px solid #e2e8f0;white-space:nowrap;">${label}</span>` : ''}
      </div>
    `,
    iconSize: [30, 44],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}

function MapRecenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.lat != null && center.lng != null) {
      map.setView([center.lat, center.lng], zoom || map.getZoom(), { animate: true });
    }
  }, [center?.lat, center?.lng, zoom, map]);
  return null;
}

const TILE_PROVIDERS = {
  osm: {
    name: 'Street',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  dark: {
    name: 'Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CARTO &copy; OpenStreetMap',
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
  },
};

/**
 * Enterprise Real Interactive Map powered by OpenStreetMap / Leaflet.
 * Supports street, dark, and satellite views with dynamic driver/stop overlays.
 */
export default function LeafletMap({
  center = { lat: 28.4744, lng: 77.0732 },
  zoom = 14,
  height = 400,
  drivers = [],
  points = [],
  route = [],
  markers = [],
  className = '',
}) {
  const { isDark } = useTheme();
  const [mapType, setMapType] = useState(isDark ? 'dark' : 'osm');

  // Normalize center
  const validCenter = center && center.lat != null ? [center.lat, center.lng] : [28.4744, 77.0732];

  // Polyline positions
  const polylinePositions = (route || [])
    .filter((p) => p && (p.lat != null || Array.isArray(p)))
    .map((p) => (Array.isArray(p) ? p : [p.lat, p.lng]));

  return (
    <div
      className={`leaflet-map-wrapper relative w-full overflow-hidden rounded-2xl border border-slate-200 shadow-soft dark:border-white/10 ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      <style>{`
        @keyframes pulse-ring { 0% { transform: scale(0.9); opacity: 0.9; } 100% { transform: scale(2.4); opacity: 0; } }
        .custom-driver-icon, .custom-point-icon { background: transparent !important; border: none !important; }
        .leaflet-container { height: 100%; width: 100%; font-family: inherit; z-index: 1; }
      `}</style>

      {/* Layer Switcher Controls */}
      <div className="absolute right-3 top-3 z-[1000] flex items-center gap-1 rounded-xl bg-white/90 p-1 shadow-card backdrop-blur dark:bg-slate-900/90">
        <button
          type="button"
          onClick={() => setMapType('osm')}
          className={`rounded-lg px-2 py-1 text-xs font-semibold transition-all ${
            mapType === 'osm' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
          }`}
        >
          Street
        </button>
        <button
          type="button"
          onClick={() => setMapType('dark')}
          className={`rounded-lg px-2 py-1 text-xs font-semibold transition-all ${
            mapType === 'dark' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
          }`}
        >
          Dark
        </button>
        <button
          type="button"
          onClick={() => setMapType('satellite')}
          className={`rounded-lg px-2 py-1 text-xs font-semibold transition-all ${
            mapType === 'satellite' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
          }`}
        >
          Satellite
        </button>
      </div>

      <MapContainer
        center={validCenter}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        scrollWheelZoom={true}
      >
        <TileLayer
          url={TILE_PROVIDERS[mapType]?.url || TILE_PROVIDERS.osm.url}
          attribution={TILE_PROVIDERS[mapType]?.attribution || TILE_PROVIDERS.osm.attribution}
        />
        <MapRecenter center={center} zoom={zoom} />

        {/* Route Polyline on real roads */}
        {polylinePositions.length >= 2 && (
          <Polyline
            positions={polylinePositions}
            pathOptions={{ color: '#2563EB', weight: 5, opacity: 0.85, lineJoin: 'round' }}
          />
        )}

        {/* Drivers overlay */}
        {drivers.map((d, i) => {
          const lat = d.lat ?? d.location?.lat;
          const lng = d.lng ?? d.location?.lng;
          if (lat == null || lng == null) return null;
          return (
            <Marker
              key={d.id || `drv_${i}`}
              position={[lat, lng]}
              icon={createDriverIcon(d.name || 'Driver', d.status)}
            >
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-slate-800">{d.name || 'Field Driver'}</p>
                  <p className="text-slate-500">Status: {d.status || 'Active'}</p>
                  {d.speed && <p className="text-slate-500">Speed: {d.speed.toFixed(1)} km/h</p>}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Waypoints & Stops overlay */}
        {points.map((p, i) => {
          const lat = p.lat ?? p.location?.lat;
          const lng = p.lng ?? p.location?.lng;
          if (lat == null || lng == null) return null;
          return (
            <Marker
              key={p.id || `pt_${i}`}
              position={[lat, lng]}
              icon={createPointIcon(p.label || p.name || p.customer, p.type, p.number || (i + 1))}
            >
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-slate-800">{p.label || p.name || p.customer}</p>
                  {p.address && <p className="text-slate-500">{p.address}</p>}
                  {p.eta && <p className="font-medium text-primary">ETA: {p.eta}</p>}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Legacy markers prop */}
        {markers.map((m, i) => {
          if (!m.position || m.position.lat == null) return null;
          return (
            <Marker
              key={m.id || `m_${i}`}
              position={[m.position.lat, m.position.lng]}
              icon={createPointIcon(m.label, m.type)}
            >
              {m.label && (
                <Popup>
                  <p className="text-xs font-bold text-slate-800">{m.label}</p>
                </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
