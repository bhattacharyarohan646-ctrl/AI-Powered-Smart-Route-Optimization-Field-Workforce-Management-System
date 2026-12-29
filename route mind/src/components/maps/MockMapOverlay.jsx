import { Truck } from 'lucide-react';

/**
 * Mock-mode map overlay.
 *
 * When Google Maps is not configured (no API key), this component renders a
 * styled grid background with HTML-positioned markers and route segments so the
 * live tracking UI still works and looks professional in development.
 *
 * @param {object} props
 * @param {object} props.center - { lat, lng } (clamped to mock bounds)
 * @param {Array<object>} props.drivers - [{ id, lat, lng, name, status }]
 * @param {Array<object>} props.points - [{ id, lat, lng, label, type }]
 * @param {Array<object>} props.route - [{ lat, lng }]
 * @param {number} [props.height]
 */
export default function MockMapOverlay({
  center = { lat: 30.25, lng: -97.75 },
  drivers = [],
  points = [],
  route = [],
  height = 400,
}) {
  // Project lat/lng onto a normalized 0..1 space within the container.
  const BOUNDS = {
    minLat: 30.15,
    maxLat: 30.35,
    minLng: -97.85,
    maxLng: -97.65,
  };

  const px = (lat, lng) => {
    const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
    const y = ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
    return { x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) };
  };

  const routePath = route?.length
    ? route.map((p) => px(p.lat, p.lng))
    : [];

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-2xl"
      style={{ height }}
    >
      {/* Grid background */}
      <div className="bg-grid absolute inset-0 opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.06] via-transparent to-secondary/[0.06]" />

      {/* Route polyline */}
      {routePath.length > 1 && (
        <svg className="absolute inset-0 h-full w-full" style={{ overflow: 'visible' }}>
          <polyline
            points={routePath.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="6 4"
            opacity="0.85"
          />
        </svg>
      )}

      {/* Route direction dots on the polyline */}
      {routePath.map((p, i) => (
        <span
          key={i}
          className="absolute h-1.5 w-1.5 rounded-full bg-primary"
          style={{ left: `calc(${p.x}% - 3px)`, top: `calc(${p.y}% - 3px)` }}
        />
      ))}

      {/* Points (warehouse/customer/stops) */}
      {points.map((pt, i) => {
        const pos = px(pt.lat, pt.lng);
        const isWarehouse = pt.type === 'warehouse';
        const isCustomer = pt.type === 'customer';
        return (
          <button
            key={pt.id || i}
            className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-card ring-2 ring-white ${isWarehouse ? 'bg-secondary' : isCustomer ? 'bg-warning' : 'bg-primary'}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            title={pt.label}
          >
            {pt.number ?? i + 1}
          </button>
        );
      })}

      {/* Drivers */}
      {drivers.map((d) => {
        const pos = px(d.lat, d.lng);
        const online = d.status !== 'offline';
        return (
          <div
            key={d.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1.5 shadow-card ring-2 ring-white ${online ? 'bg-success' : 'bg-slate-400'} ${d.status === 'busy' ? 'bg-warning' : ''}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            title={d.name || 'Driver'}
          >
            <Truck size={14} className="text-white" />
          </div>
        );
      })}

      {/* Center marker */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${px(center.lat, center.lng).x}%`, top: `${px(center.lat, center.lng).y}%` }}
      >
        <div className="relative flex h-8 w-8 items-center justify-center">
          <span className="absolute h-8 w-8 animate-ping rounded-full bg-primary/30" />
          <span className="relative h-4 w-4 rounded-full bg-primary ring-2 ring-white" />
        </div>
      </div>

      {/* MockMode badge */}
      <span className="absolute left-3 top-3 z-10 rounded-md bg-slate-900/70 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur">
        Demo Map
      </span>
    </div>
  );
}
