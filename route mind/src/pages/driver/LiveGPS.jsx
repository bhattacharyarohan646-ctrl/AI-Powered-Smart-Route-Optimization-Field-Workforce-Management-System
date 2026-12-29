import { motion } from 'framer-motion';
import { MapPin, Navigation, Clock, Signal, ChevronRight, Truck, Satellite, WifiOff } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Toggle from '../../components/ui/Toggle';
import Button from '../../components/ui/Button';
import { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useBroadcastLocation } from '../../hooks';
import { useOptimizationStops, useWarehouse } from '../../hooks/query';
import LiveMap, { DriverMarker, Marker, RoutePolyline } from '../../components/maps/LiveMap';
import { createGeofenceMonitor } from '../../services/tracking/geofence';
import { GEOFENCE } from '../../constants/gps';
import { formatDistance } from '../../utils/formatters';

/**
 * Live GPS tracking page — broadcasts the driver's real-time location and
 * shows it on a live map with geofence detection around delivery zones.
 */
export default function LiveGPS() {
  const { user } = useAuth();
  const { data: stops } = useOptimizationStops();
  const { data: warehouse } = useWarehouse();

  const driverId = user?.id || 'drv_001';
  const target = stops?.[0]?.location || warehouse?.location;

  const [broadcasting, setBroadcasting] = useState(true);
  const [geofenceEvents, setGeofenceEvents] = useState([]);

  // Build geofence zones from warehouse + stops.
  const zones = useMemo(() => {
    const z = [];
    if (warehouse?.location) {
      z.push({
        id: warehouse.id || 'wh_001',
        name: warehouse.name || 'Warehouse',
        type: 'warehouse',
        location: warehouse.location,
        radiusM: GEOFENCE.WAREHOUSE_RADIUS_M,
      });
    }
    (stops || []).forEach((s) => {
      if (s.location) {
        z.push({
          id: s.id,
          name: s.name || s.customer,
          type: 'customer',
          location: s.location,
          radiusM: GEOFENCE.CUSTOMER_RADIUS_M,
        });
      }
    });
    return z;
  }, [stops, warehouse]);

  const { isBroadcasting, position, start, stop, isOnline } = useBroadcastLocation({
    driverId,
    target,
    autoStart: true,
    meta: { status: 'online', routeId: 'RT-2024-091' },
  });

  const handleToggle = (val) => {
    setBroadcasting(val);
    if (val) start();
    else stop();
  };

  // Monitor geofence when position changes.
  useMemo(() => {
    if (!position) return;
    const monitor = createGeofenceMonitor(zones, (ev) => {
      setGeofenceEvents((prev) => [{ ...ev, label: ev.type === 'enter' ? 'Entered' : 'Exited' }, ...prev].slice(0, 6));
    });
    monitor.updatePosition(position);
  }, [position, zones]);

  const recentLocations = [
    { place: '100 Feet Road, Indiranagar', time: '2 min ago', status: 'success' },
    { place: 'MG Road, Bengaluru', time: '18 min ago', status: 'success' },
    { place: 'Bengaluru Central Hub', time: '45 min ago', status: 'default' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live GPS"
        subtitle="Share your real-time location"
        actions={
          <div className="flex items-center gap-3">
            {!isOnline && <Badge color="warning"><WifiOff size={12} /> Offline</Badge>}
            <Badge color={isBroadcasting ? 'success' : 'default'} dot>
              {isBroadcasting ? 'Broadcasting' : 'Paused'}
            </Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Live map */}
        <Card className="relative overflow-hidden bg-gradient-primary/5 lg:col-span-2">
          <LiveMap
            center={position || target || { lat: 30.2502, lng: -97.7502 }}
            height={420}
            drivers={position ? [{ id: driverId, ...position, name: user?.name, status: 'online' }] : []}
            points={(stops || []).slice(0, 6).map((s, i) => ({
              id: s.id,
              lat: s.location.lat,
              lng: s.location.lng,
              label: s.name || s.customer,
              type: 'customer',
              number: i + 1,
            }))}
            route={
              position && target
                ? [position, target]
                : warehouse?.location
                ? [warehouse.location]
                : []
            }
          >
            {({ map, maps }) => (
              <>
                {position && (
                  <DriverMarker map={map} maps={maps} position={position} heading={position.heading} status="online" name={user?.name} />
                )}
                {warehouse?.location && <Marker map={map} maps={maps} position={warehouse.location} type="warehouse" label="Warehouse" />}
                {(stops || []).slice(0, 6).map((s, i) =>
                  s.location ? (
                    <Marker key={s.id} map={map} maps={maps} position={s.location} type="customer" label={s.name || s.customer} />
                  ) : null
                )}
                {position && target && <RoutePolyline map={map} maps={maps} path={[position, target]} color="#22C55E" />}
              </>
            )}
          </LiveMap>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Broadcast Settings" />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Location broadcasting</p>
                  <p className="text-sm text-slate-400">Share location with fleet manager</p>
                </div>
                <Toggle checked={broadcasting} onChange={handleToggle} />
              </div>
            </div>
          </Card>

          {/* Current position stats */}
          <Card>
            <CardHeader title="Current Position" />
            {position ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-3">
                  <Signal className="text-success" size={18} />
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-white">
                      {position.lat.toFixed(5)}°, {position.lng.toFixed(5)}°
                    </p>
                    <p className="text-xs text-slate-400">Updated just now · accuracy {position.accuracy ?? 12}m</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
                    <Navigation className="mx-auto mb-1 text-primary" size={18} />
                    <p className="text-xs text-slate-400">Heading</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">{Math.round(position.heading || 0)}°</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
                    <Truck className="mx-auto mb-1 text-secondary" size={18} />
                    <p className="text-xs text-slate-400">Speed</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                      {position.speed ? `${position.speed.toFixed(1)} km/h` : 'Idle'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Acquiring GPS fix…</p>
            )}
          </Card>

          {/* Geofence events */}
          <Card>
            <CardHeader title="Zone Activity" subtitle="Geofence enter/exit events" />
            <div className="space-y-3">
              {geofenceEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No zone crossings yet.</p>
              ) : (
                geofenceEvents.map((ev, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <div className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-slate-50 dark:hover:bg-white/5">
                      <div className="flex items-center gap-3">
                        <div className={`h-2.5 w-2.5 rounded-full ${ev.type === 'enter' ? 'bg-success' : 'bg-warning'}`} />
                        <div>
                          <span className="text-sm text-slate-700 dark:text-slate-300">{ev.zoneName}</span>
                          <p className="text-xs text-slate-400">{ev.label} zone · {ev.distanceM}m</p>
                        </div>
                      </div>
                      <Badge color={ev.type === 'enter' ? 'success' : 'warning'}>{ev.type}</Badge>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
