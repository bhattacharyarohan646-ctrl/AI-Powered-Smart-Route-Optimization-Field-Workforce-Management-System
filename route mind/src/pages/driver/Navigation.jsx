import { motion } from 'framer-motion';
import {
  Navigation,
  MapPin,
  Clock,
  Phone,
  Package,
  ChevronRight,
  Info,
  Zap,
  Route,
  AlertTriangle,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useDriverTasks, useRoutes } from '../../hooks/query';
import { useOptimization } from '../../hooks/useOptimization';
import { useAuth } from '../../context/AuthContext';
import { useBroadcastLocation, useLiveRoute } from '../../hooks';
import { useWarehouse } from '../../hooks/query';
import LiveMap, { DriverMarker, Marker, RoutePolyline } from '../../components/maps/LiveMap';
import { createDeviationMonitor } from '../../services/tracking/deviation';
import { formatDistance } from '../../utils/formatters';

/**
 * Turn-by-turn navigation interface — powered by the AI ETA engine + live GPS.
 */
export default function DriverNavigation() {
  const { user } = useAuth();
  const { data: tasks } = useDriverTasks();
  const { data: routes } = useRoutes();
  const { data: optimized } = useOptimization();
  const { data: warehouse } = useWarehouse();

  const driverId = user?.uid || user?.id || 'drv_001';

  // Resolve assigned route
  const activeRoute = (routes || []).find((r) => r.driverId === driverId || r.status === 'in_progress' || r.status === 'assigned') || routes?.[0];

  const ordered = (tasks?.length > 0 ? tasks : null) || activeRoute?.stopOrder || optimized?.stops || [];
  const next = tasks?.find((t) => t.status === 'in_progress') || tasks?.find((t) => t.status === 'pending') || ordered?.[0];

  // Live GPS broadcast + route.
  const target = next?.location || (next?.lat && next?.lng ? { lat: next.lat, lng: next.lng } : null) || ordered?.[0]?.location || warehouse?.location;
  const { position, isBroadcasting } = useBroadcastLocation({
    driverId,
    target,
    autoStart: true,
    meta: { status: 'busy', routeId: activeRoute?.id || 'RT-2024-091' },
  });

  const { liveETA, route } = useLiveRoute({
    driverId,
    stops: ordered,
    completedCount: (tasks || []).filter((t) => t.status === 'completed').length,
  });

  // Deviation status.
  const deviationOk = route?.length >= 2;
  const deviationHeading = position && route?.length >= 2
    ? createDeviationMonitor(route, () => {}).updatePosition(position)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Navigation"
        subtitle="AI-guided turn-by-turn directions"
        actions={<Badge color="primary"><Navigation size={14} /> Live</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Live map */}
        <Card className="relative overflow-hidden lg:col-span-2 lg:h-auto">
          <LiveMap
            center={position || target || { lat: 30.2502, lng: -97.7502 }}
            height={460}
            drivers={position ? [{ id: driverId, ...position, name: user?.name, status: 'busy' }] : []}
            points={(ordered || []).slice(0, 8).map((s, i) => ({
              id: s.id,
              lat: s.location?.lat,
              lng: s.location?.lng,
              label: s.name || s.customer,
              type: 'customer',
              number: i + 1,
            }))}
            route={route || (position && target ? [position, target] : [])}
          >
            {({ map, maps }) => (
              <>
                {position && <DriverMarker map={map} maps={maps} position={position} heading={position.heading} status="busy" name={user?.name} />}
                {warehouse?.location && <Marker map={map} maps={maps} position={warehouse.location} type="warehouse" label="Warehouse" />}
                {(ordered || []).slice(0, 8).map((s, i) =>
                  s.location ? (
                    <Marker key={s.id || i} map={map} maps={maps} position={s.location} type="customer" label={s.name || s.customer} />
                  ) : null
                )}
                {route && route.length >= 2 && <RoutePolyline map={map} maps={maps} path={route} color="#2563EB" />}
              </>
            )}
          </LiveMap>

          {/* Deviation banner */}
          {deviationHeading?.deviated && (
            <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center gap-2 rounded-xl bg-danger/90 px-4 py-2.5 text-sm text-white shadow-card backdrop-blur">
              <AlertTriangle size={16} />
              Off route by {formatDistance(deviationHeading.deviationKm)} — re-routing suggested
            </div>
          )}
        </Card>

        {/* Next stop */}
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Next Stop</h3>
              <Badge color={isBroadcasting ? 'primary' : 'default'} dot>
                {isBroadcasting ? 'Live GPS' : 'Not broadcasting'}
              </Badge>
            </div>
            {next ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <MapPin className="text-primary" size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{next.name || next.customer}</p>
                    <p className="text-sm text-slate-400">{next.address}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
                    <Clock className="mx-auto mb-1 text-primary" size={18} />
                    <p className="text-xs text-slate-400">ETA</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                      {liveETA ? `${Math.round(liveETA.minutes)} min` : (next.time || '—')}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
                    <Package className="mx-auto mb-1 text-primary" size={18} />
                    <p className="text-xs text-slate-400">Items</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">{next.items?.length || 1}</p>
                  </div>
                </div>
                {liveETA && (
                  <div className="rounded-xl bg-primary/5 p-3 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-primary">Live ETA:</span>{' '}
                    {liveETA.distanceKm.toFixed(1)} km · {Math.round(liveETA.durationSeconds / 60)} min travel
                  </div>
                )}
                {next.notes && (
                  <div className="flex items-start gap-2 rounded-xl bg-warning/5 p-3 text-sm text-warning">
                    <Info size={16} className="mt-0.5" />
                    <p>{next.notes}</p>
                  </div>
                )}
                <Button fullWidth icon={Navigation} onClick={() => {
                  if (target) {
                    window.open(`https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`, '_blank');
                  }
                }}>
                  Open Google Maps
                </Button>
                <Button variant="secondary" fullWidth icon={Phone}>Call Customer</Button>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No active stop.</p>
            )}
          </Card>

          <Card>
            <h3 className="mb-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Stops
            </h3>
            <div className="space-y-2">
              {ordered?.slice(1, 5).map((t, i) => (
                <button
                  key={t.id || i}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-500 dark:bg-white/10 dark:text-slate-300">
                    {i + 2}
                  </span>
                  <span className="flex-1 text-sm text-slate-700 dark:text-slate-300">{t.name || t.customer}</span>
                  <ChevronRight size={14} className="text-slate-300" />
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
