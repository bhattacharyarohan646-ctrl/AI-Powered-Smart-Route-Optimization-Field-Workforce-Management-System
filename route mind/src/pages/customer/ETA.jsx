import { motion } from 'framer-motion';
import { Clock, Truck, MapPin, CheckCircle2, AlertTriangle, Zap } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { useCustomerOrders, useDriverTasks, useWarehouse } from '../../hooks/query';
import { useOptimization } from '../../hooks/useOptimization';
import { formatDateTime, formatDuration } from '../../utils/formatters';
import { useLivePosition } from '../../hooks';
import { computeNextStopETA } from '../../services/optimization/etaEngine';
import LiveMap from '../../components/maps/LiveMap';

/**
 * Customer ETA & status page — uses the AI ETA engine's live predictions.
 */
export default function CustomerETA() {
  const { data: orders } = useCustomerOrders();
  const { data: tasks } = useDriverTasks();
  const { data: warehouse } = useWarehouse();
  const { data: optimized } = useOptimization();

  const activeOrders = orders?.filter((o) => o.status !== 'delivered') || [];
  const activeTask = tasks?.find((t) => t.status === 'in_progress') || tasks?.[0];
  const activeOrder = activeOrders[0] || orders?.[0];

  const customerLocation = activeTask?.location || (activeTask?.lat && activeTask?.lng ? { lat: activeTask.lat, lng: activeTask.lng } : null) || { lat: 22.5868, lng: 88.4178 };
  const driverId = activeOrder?.driverId || activeTask?.driverId || 'drv_001';

  // Live driver position with fallback to delivery's driverLocation
  const { position: livePos } = useLivePosition(driverId, { enabled: !!driverId });
  const driverPosition = livePos || activeOrder?.driverLocation || activeOrder?.location || null;
  const liveDriverETA = driverPosition && customerLocation ? computeNextStopETA(driverPosition, customerLocation) : null;

  // Live ETA for the active order computed by the engine.
  const liveETA = optimized?.eta;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ETA & Status"
        subtitle="AI-powered estimated arrival times for your deliveries"
        actions={<Badge color="primary"><Clock size={14} /> Live</Badge>}
      />

      {/* Live driver map */}
      <Card className="relative overflow-hidden">
        <CardHeader
          title="Live Driver Tracking"
          subtitle={driverPosition ? 'Driver is on the way' : 'Waiting for driver position'}
          action={<Badge color={driverPosition ? 'success' : 'default'} dot>{driverPosition ? 'Live' : 'Pending'}</Badge>}
        />
        <LiveMap
          center={driverPosition || customerLocation}
          height={300}
          drivers={driverPosition ? [{ id: driverId, ...driverPosition, name: activeOrder?.driver || 'Vikram Singh', status: 'busy' }] : []}
          points={[{ id: 'destination', lat: customerLocation.lat, lng: customerLocation.lng, label: 'Your location', type: 'customer' }]}
          route={driverPosition && customerLocation ? [driverPosition, customerLocation] : []}
        />
        {liveDriverETA && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">ETA</p>
              <p className="mt-1 font-display text-lg font-bold text-primary">{Math.round(liveDriverETA.minutes)} min</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">Distance</p>
              <p className="mt-1 font-display text-lg font-bold text-slate-800 dark:text-white">
                {liveDriverETA.distanceKm != null ? `${liveDriverETA.distanceKm.toFixed(1)} km` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">Remaining</p>
              <p className="mt-1 font-display text-lg font-bold text-secondary">{Math.round(liveDriverETA.durationSeconds / 60)} min</p>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Active orders */}
        <div className="lg:col-span-2">
          {activeOrders.length === 0 ? (
            <Card>
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto mb-3 text-success" size={40} />
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  All deliveries completed
                </h3>
                <p className="mt-1 text-sm text-slate-400">No active deliveries right now.</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {activeOrders.map((o, i) => (
                <motion.div key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card hover className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-primary/10">
                          <Truck className="text-primary" size={22} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-900 dark:text-white">{o.id}</h3>
                            <Badge color="primary" dot>In Transit</Badge>
                          </div>
                          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{o.items} · {o.driver}</p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><MapPin size={12} /> {o.address}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          {liveDriverETA ? `${Math.round(liveDriverETA.minutes)} min` : formatDateTime(o.eta)}
                        </p>
                        <p className="text-xs text-slate-400">Estimated arrival</p>
                        {liveETA && (
                          <p className="mt-1 flex items-center justify-end gap-1 text-xs font-medium text-primary">
                            <Zap size={12} /> {formatDuration(Math.round(liveETA.remainingTime / 60))} remaining
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Status summary */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="AI Trip Summary" subtitle="Live from the ETA engine" />
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Truck size={14} className="text-primary" /> In transit
                </span>
                <span className="font-medium">{activeOrders.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <CheckCircle2 size={14} className="text-success" /> Delivered
                </span>
                <span className="font-medium">{orders?.filter((o) => o.status === 'delivered').length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <AlertTriangle size={14} className="text-warning" /> Delayed
                </span>
                <span className="font-medium">1</span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Average Delivery Time" />
            <div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-white/5">
              <p className="font-display text-3xl font-bold text-primary">1.5 days</p>
              <p className="mt-1 text-xs text-slate-400">Across all orders</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
