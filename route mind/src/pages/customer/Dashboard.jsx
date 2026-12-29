import { motion, AnimatePresence } from 'framer-motion';
import { Package, Truck, MapPin, Clock, CheckCircle2, Navigation, Phone } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import { useCustomerStats, useCustomerOrders, useDriverTasks, useWarehouse } from '../../hooks/query';
import { useAuth } from '../../context/AuthContext';
import { getGreeting, formatDateTime, formatDuration } from '../../utils/formatters';
import { useLivePosition } from '../../hooks';
import { computeNextStopETA } from '../../services/optimization/etaEngine';
import LiveMap from '../../components/maps/LiveMap';

const trackingSteps = [
  { label: 'Order Placed', time: 'Today, 9:00 AM', done: true },
  { label: 'Manifest & Route Optimized', time: 'Today, 9:30 AM', done: true },
  { label: 'Out for Delivery', time: 'In Progress', done: true },
  { label: 'Delivered', time: 'Pending confirmation', done: false },
];

/**
 * Customer dashboard — Track delivery with live driver location.
 */
export default function CustomerDashboard() {
  const { user } = useAuth();
  const { data: stats } = useCustomerStats();
  const { data: orders } = useCustomerOrders();
  const { data: tasks } = useDriverTasks();
  const { data: warehouse } = useWarehouse();

  const activeTask = tasks?.find((t) => t.status === 'in_progress') || tasks?.[0];
  const activeOrder = orders?.find((o) => o.status === 'out_for_delivery') || orders?.[0];

  const customerLocation = activeTask?.location || (activeTask?.lat && activeTask?.lng ? { lat: activeTask.lat, lng: activeTask.lng } : null) || { lat: 22.5868, lng: 88.4178 };
  const driverId = activeOrder?.driverId || activeTask?.driverId || 'drv_001';

  // Live driver position (assigned driver).
  const { position: driverPosition } = useLivePosition(driverId, { enabled: true });

  // Live ETA from driver to customer.
  const liveETA = driverPosition && customerLocation ? computeNextStopETA(driverPosition, customerLocation) : null;

  const isDelivered = activeOrder?.status === 'delivered' || activeTask?.status === 'completed';
  const steps = [
    { label: 'Order Placed', time: 'Today, 9:00 AM', done: true },
    { label: 'Manifest & Route Optimized', time: 'Today, 9:30 AM', done: true },
    { label: 'Out for Delivery', time: 'In Progress', done: true },
    { label: 'Delivered', time: isDelivered ? 'Delivered & Verified' : 'Pending', done: isDelivered },
  ];

  const userName = user?.name ? user.name.split(' ')[0] : 'Valued Customer';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${userName}`}
        subtitle="Track your live deliveries"
        actions={<Badge color="primary"><Truck size={14} /> {stats?.activeDeliveries ?? 0} Active</Badge>}
      />

      {/* Active delivery tracking */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-primary p-6 text-white">
          <div className="bg-grid absolute inset-0 opacity-20" />
          <div className="relative">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm text-white/70">Order {activeOrder?.id || 'ORD-88241'}</p>
                <h2 className="mt-1 font-display text-2xl font-bold">{activeOrder?.items}</h2>
                <p className="mt-2 flex items-center gap-1 text-sm text-white/80">
                  <MapPin size={14} /> Out for delivery · ETA {liveETA ? `${Math.round(liveETA.minutes)} min` : formatDateTime(activeOrder?.eta)}
                </p>
              </div>
              <div className="flex gap-3">
                <button className="rounded-xl bg-white/20 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-white/30">
                  <span className="flex items-center gap-2"><Navigation size={16} /> Track Live</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Live driver map */}
      <Card className="relative overflow-hidden">
        <CardHeader
          title="Live Delivery Map"
          subtitle={driverPosition ? 'Driver location updating live' : 'Waiting for driver location'}
          action={<Badge color={driverPosition ? 'success' : 'default'} dot>{driverPosition ? 'Live' : 'Pending'}</Badge>}
        />
        <LiveMap
          center={driverPosition || customerLocation}
          height={360}
          drivers={driverPosition ? [{ id: driverId, ...driverPosition, name: activeOrder?.driver || 'Vikram Singh', status: 'busy' }] : []}
          points={[{ id: 'destination', lat: customerLocation.lat, lng: customerLocation.lng, label: 'Your delivery address', type: 'customer' }]}
          route={driverPosition && customerLocation ? [driverPosition, customerLocation] : []}
        />
        {liveETA && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">ETA</p>
              <p className="mt-1 font-display text-lg font-bold text-primary">{Math.round(liveETA.minutes)} min</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">Distance</p>
              <p className="mt-1 font-display text-lg font-bold text-slate-800 dark:text-white">{liveETA.distanceKm.toFixed(1)} km</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
              <p className="text-xs text-slate-400">Arrival</p>
              <p className="mt-1 font-display text-lg font-bold text-secondary">{formatDateTime(liveETA.etaDate)}</p>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Tracking timeline */}
        <Card className="lg:col-span-2">
          <CardHeader title="Tracking Timeline" subtitle={activeOrder?.id || 'ORD-88241'} action={<Badge color={isDelivered ? 'success' : 'primary'} dot>{isDelivered ? 'Delivered' : 'In Transit'}</Badge>} />
          <div className="space-y-0">
            {steps.map((step, i) => (
              <motion.div key={step.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${
                      step.done ? 'bg-success text-white' : 'bg-slate-100 text-slate-400 dark:bg-white/10'
                    }`}>
                      {step.done ? <CheckCircle2 size={18} /> : <Clock size={16} />}
                    </span>
                    {i < steps.length - 1 && (
                      <div className={`w-px flex-1 ${step.done ? 'bg-success' : 'bg-slate-200 dark:bg-white/10'}`} />
                    )}
                  </div>
                  <div className="pb-6">
                    <p className={`font-medium ${step.done ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                      {step.label}
                    </p>
                    <p className={`text-sm ${step.done ? 'text-slate-500 dark:text-slate-400' : 'text-slate-400'}`}>
                      {step.time}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Delivery info */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Delivery Details" />
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Truck className="text-primary" size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">RouteMind Express</p>
                  <p className="text-xs text-slate-400">Carrier</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10">
                  <Package className="text-success" size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">{activeOrder?.tracking}</p>
                  <p className="text-xs text-slate-400">Tracking number</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <MapPin className="text-primary" size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">{activeOrder?.address}</p>
                  <p className="text-xs text-slate-400">Delivery address</p>
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/5">
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-slate-500">Delivery progress</span>
                <span className="font-medium text-primary">72%</span>
              </div>
              <ProgressBar value={72} color="primary" />
            </div>
          </Card>

          <Card>
            <CardHeader title="Delivery Driver" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-primary text-white font-semibold">
                  JC
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">{activeOrder?.driver}</p>
                  <p className="text-xs text-slate-400">Your delivery partner</p>
                </div>
              </div>
              <Button variant="secondary" size="sm"><Phone size={14} /> Contact</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
