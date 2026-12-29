import { useState } from 'react';
import { MapPin, Truck, Clock, Route as RouteIcon, Users, ShieldAlert, X } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import LiveMap from '../maps/LiveMap';

function DeliveryListCard({ title, deliveries = [] }) {
  if (!deliveries.length) {
    return (
      <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5">
        {title}: No matching deliveries found.
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white dark:border-white/10 dark:bg-dark-card">
      <div className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/5 dark:bg-white/5 dark:text-slate-200">
        {title} ({deliveries.length})
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] text-slate-400 dark:border-white/5">
              <th className="px-2.5 py-1.5">ID</th>
              <th className="px-2.5 py-1.5">Customer</th>
              <th className="px-2.5 py-1.5">Status</th>
              <th className="px-2.5 py-1.5">Driver</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {deliveries.slice(0, 8).map((d) => (
              <tr key={d.id || d.orderId}>
                <td className="px-2.5 py-1.5 font-mono font-medium text-slate-800 dark:text-slate-100">
                  {d.id || d.orderId}
                </td>
                <td className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300">{d.customerName || '—'}</td>
                <td className="px-2.5 py-1.5">
                  <Badge variant={d.status === 'delivered' ? 'success' : d.status === 'in_transit' ? 'info' : 'warning'}>
                    {d.status}
                  </Badge>
                </td>
                <td className="px-2.5 py-1.5 text-slate-500">{d.driverId || 'Unassigned'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OptimizationResultCard({ data, onShowMap }) {
  const stops = data.orderedStops || [];
  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-semibold text-primary">
          <RouteIcon size={14} />
          {data.algorithm || 'Route Optimization'}
        </span>
        <Badge variant="info">{String(data.distanceMethod || 'haversine').toUpperCase()}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <span className="text-slate-500">Optimized Distance:</span>{' '}
          <strong className="text-slate-900 dark:text-white">{data.totalDistanceKm} km</strong>
        </div>
        <div>
          <span className="text-slate-500">Original Distance:</span>{' '}
          <strong className="text-slate-900 dark:text-white">{data.originalDistanceKm} km</strong>
        </div>
        <div>
          <span className="text-slate-500">Saved:</span>{' '}
          <strong className="text-emerald-600">{data.distanceSavedKm} km ({data.savingPercent}%)</strong>
        </div>
        <div>
          <span className="text-slate-500">Runtime:</span>{' '}
          <strong className="text-slate-900 dark:text-white">{data.runtimeMs} ms</strong>
        </div>
      </div>
      {stops.length > 0 && (
        <div className="text-[11px] text-slate-600 dark:text-slate-300">
          <span className="font-medium">Sequence:</span>{' '}
          {stops.map((s) => s.name || s.id).join(' → ')}
        </div>
      )}
      {stops.some((s) => Number.isFinite(s.lat) || Number.isFinite(s.location?.lat)) && (
        <Button size="sm" variant="secondary" icon={MapPin} onClick={() => onShowMap(stops)}>
          Show on Map
        </Button>
      )}
    </div>
  );
}

function DriverStatusCard({ data }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white p-3 text-xs space-y-1.5 dark:border-white/10 dark:bg-dark-card">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-white">
          <Truck size={14} className="text-primary" />
          {data.name}
        </span>
        <Badge variant={data.status === 'available' ? 'success' : 'info'}>{data.status}</Badge>
      </div>
      <p className="text-slate-500">Assigned Active Deliveries: <strong>{data.assignedDeliveryCount}</strong></p>
      {data.location && (
        <p className="font-mono text-[11px] text-slate-500">
          Location: {data.location.lat.toFixed(4)}, {data.location.lng.toFixed(4)}
        </p>
      )}
    </div>
  );
}

function EtaCard({ data }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white p-3 text-xs space-y-1 dark:border-white/10 dark:bg-dark-card">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-white">
          <Clock size={14} className="text-primary" />
          Order {data.orderId}
        </span>
        <Badge variant={data.isEstimated ? 'warning' : 'success'}>
          {data.isEstimated ? 'Estimated ETA' : 'Actual Arrival'}
        </Badge>
      </div>
      {data.isEstimated ? (
        <p className="text-slate-600 dark:text-slate-300">
          {data.estimatedMinutes !== null
            ? `~${data.estimatedMinutes} min (${data.distanceKm} km)`
            : data.note || 'ETA unavailable'}
        </p>
      ) : (
        <p className="text-slate-600 dark:text-slate-300">Arrived at {data.actualArrivalTime}</p>
      )}
    </div>
  );
}

function WhatIfCard({ data }) {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
          <Users size={14} />
          What-If Simulation ({data.driverCount} Drivers)
        </span>
        <Badge variant="warning">Simulation</Badge>
      </div>
      <p className="text-slate-600 dark:text-slate-300">
        Estimated Total Distance: <strong>{data.estimatedTotalDistanceKm} km</strong>
        {data.originalSingleRouteDistanceKm ? ` (Single-route: ${data.originalSingleRouteDistanceKm} km)` : ''}
      </p>
      <div className="space-y-1">
        {(data.assignments || []).map((a) => (
          <div key={a.virtualDriver} className="text-[11px] text-slate-600 dark:text-slate-300">
            <strong>{a.virtualDriver}:</strong> {a.stops.length ? a.stops.join(', ') : 'No stops'} ({a.estimatedDistanceKm} km)
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ToolResultCards({ toolResults = [] }) {
  const [mapStops, setMapStops] = useState(null);

  if (!toolResults.length) return null;

  const renderCard = (item, idx) => {
    if (item.error) {
      return (
        <div key={idx} className="flex items-center gap-1.5 rounded-xl bg-danger/10 p-2.5 text-xs text-danger">
          <ShieldAlert size={14} className="flex-shrink-0" />
          <span>{item.error.error || 'Tool error'}</span>
        </div>
      );
    }

    const res = item.result;
    if (!res || res.requiresConfirmation) return null;

    switch (item.toolName) {
      case 'getDeliveries':
        return <DeliveryListCard key={idx} title="Deliveries" deliveries={res.deliveries} />;
      case 'getLateDeliveries':
        return <DeliveryListCard key={idx} title="Late Deliveries" deliveries={res.lateDeliveries} />;
      case 'getOrderStatus':
        return <DeliveryListCard key={idx} title="Order Status" deliveries={[res]} />;
      case 'optimizeRoute':
        return <OptimizationResultCard key={idx} data={res} onShowMap={setMapStops} />;
      case 'compareAlgorithms':
        return (
          <div key={idx} className="rounded-xl border border-slate-200/70 bg-white p-3 text-xs space-y-1.5 dark:border-white/10 dark:bg-dark-card">
            <div className="font-semibold text-slate-800 dark:text-white">
              Algorithm Comparison ({res.stopCount} points · {String(res.distanceMethod || '').toUpperCase()})
            </div>
            {(res.results || []).filter((r) => !r.skipped).map((r) => (
              <div key={r.id} className="flex justify-between text-[11px]">
                <span>{r.name}</span>
                <span className="font-mono">{r.totalDistanceKm?.toFixed(2)} km · {r.runtimeMs} ms</span>
              </div>
            ))}
          </div>
        );
      case 'getDriverStatus':
        return <DriverStatusCard key={idx} data={res} />;
      case 'getETA':
        return <EtaCard key={idx} data={res} />;
      case 'whatIf':
        return <WhatIfCard key={idx} data={res} />;
      case 'getPendingRoleRequests':
        return (
          <div key={idx} className="rounded-xl border border-slate-200/70 bg-white p-3 text-xs space-y-1 dark:border-white/10 dark:bg-dark-card">
            <div className="font-semibold text-slate-800 dark:text-white">
              Pending Role Requests ({res.count})
            </div>
            {(res.requests || []).map((r) => (
              <div key={r.uid} className="text-[11px] text-slate-600 dark:text-slate-300">
                {r.name} ({r.email}) → <strong>{r.requestedRole}</strong>
              </div>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  const mapCoords = (mapStops || [])
    .map((s) => ({
      lat: Number(s.lat ?? s.location?.lat),
      lng: Number(s.lng ?? s.location?.lng),
      name: s.name || s.id,
    }))
    .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng));

  return (
    <div className="mt-2 space-y-2">
      {toolResults.map(renderCard)}

      {mapStops && mapCoords.length > 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-2xl dark:bg-dark-card">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Optimized Route Map
              </h4>
              <button
                type="button"
                onClick={() => setMapStops(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                aria-label="Close map"
              >
                <X size={18} />
              </button>
            </div>
            <LiveMap
              center={mapCoords[0]}
              height={360}
              points={mapCoords}
              route={[...mapCoords, mapCoords[0]]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
