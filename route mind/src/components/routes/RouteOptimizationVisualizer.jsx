import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Navigation,
  MapPin,
  Truck,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  Zap,
  Building,
  UserCheck,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Select from '../ui/Select';
import LiveMap from '../maps/LiveMap';
import { formatDistance, formatDuration } from '../../utils/formatters';
import { saveOptimizedRoute } from '../../services/routes/routePersistence';
import { getDrivingRoute } from '../../services/maps/directions';
import { useToast } from '../../context/ToastContext';

/**
 * Enterprise Route Optimization Visualizer.
 * Combines real Google Maps road visualization, KPIs, manual reordering,
 * driver assignment, and Firestore persistence.
 */
export default function RouteOptimizationVisualizer({
  optimizationResult,
  warehouse,
  drivers = [],
  onSaved,
  onReset,
}) {
  const toast = useToast();
  const [stops, setStops] = useState(optimizationResult?.stops || []);
  const [isManual, setIsManual] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Assignment details
  const [selectedDriverId, setSelectedDriverId] = useState(optimizationResult?.driver?.id || drivers[0]?.id || '');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);

  // Recalculated distance/time if manually reordered
  const [stats, setStats] = useState({
    distance: optimizationResult?.totalDistance || 0,
    time: optimizationResult?.totalTime || 0,
    analytics: optimizationResult?.analytics || null,
  });

  const selectedDriver = useMemo(() => {
    return drivers.find((d) => d.id === selectedDriverId) || drivers[0] || null;
  }, [drivers, selectedDriverId]);

  // Route path coordinates: Start -> Stop 1 -> Stop 2 -> ... -> (End/Depot)
  const routePoints = useMemo(() => {
    const start = warehouse?.location ? [warehouse.location] : [];
    const stopCoords = stops.map((s) => s.lat != null && s.lng != null ? { lat: s.lat, lng: s.lng } : s.location).filter(Boolean);
    const end = optimizationResult?.returnToDepot && warehouse?.location ? [warehouse.location] : [];
    return [...start, ...stopCoords, ...end];
  }, [warehouse, stops, optimizationResult?.returnToDepot]);

  // Handle manual move up/down
  const handleMoveStop = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= stops.length) return;

    const nextStops = [...stops];
    const temp = nextStops[index];
    nextStops[index] = nextStops[targetIdx];
    nextStops[targetIdx] = temp;

    // Renumber stops
    const renumbered = nextStops.map((s, i) => ({ ...s, stopNumber: i + 1 }));
    setStops(renumbered);
    setIsManual(true);
  };

  // Recalculate route after manual adjustments
  const handleRecalculate = async () => {
    setIsRecalculating(true);
    try {
      if (routePoints.length >= 2) {
        const origin = routePoints[0];
        const destination = routePoints[routePoints.length - 1];
        const waypoints = routePoints.slice(1, routePoints.length - 1);
        const res = await getDrivingRoute(origin, destination, { waypoints });
        if (res) {
          setStats((prev) => ({
            ...prev,
            distance: res.distanceKm,
            time: res.durationS,
          }));
          toast.success('Route recalculated with updated manual sequence!');
        }
      }
    } catch {
      toast.error('Failed to recalculate road path.');
    } finally {
      setIsRecalculating(false);
    }
  };

  // Save and dispatch route
  const handleSaveAndAssign = async () => {
    setIsSaving(true);
    try {
      const payload = {
        name: `Route ${new Date().toLocaleDateString('en-GB')} (${stops.length} stops)`,
        stops,
        totalDistance: stats.distance,
        totalTime: stats.time,
        startLocation: warehouse,
        returnToDepot: optimizationResult?.returnToDepot !== false,
        driver: selectedDriver,
        driverId: selectedDriver?.id,
        scheduledDate,
        optimizationType: isManual ? 'Manually Adjusted' : 'AI TSP Optimal',
      };

      const result = await saveOptimizedRoute(payload);
      if (result.success) {
        toast.success(`Route successfully deployed and assigned to ${selectedDriver?.name || 'Driver'}!`);
        onSaved?.(result.route);
      } else {
        toast.error(result.error || 'Failed to save route');
      }
    } catch (err) {
      toast.error(err.message || 'Error deploying route');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with KPIs */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-primary p-6 text-white shadow-card">
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">
                <Sparkles size={12} /> {isManual ? 'Manually Adjusted' : 'AI Optimized (OR-Tools / TSP)'}
              </span>
              {optimizationResult?.returnToDepot && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">
                  Closed Tour (Return to Depot)
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold">
              Optimal Delivery Route Generated
            </h2>
            <p className="mt-1 text-sm text-white/80">
              Start: {warehouse?.name || 'Central Hub'} · {stops.length} Delivery Destinations
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 rounded-xl bg-black/20 p-4 backdrop-blur-md">
            <div className="text-center">
              <p className="text-xs text-white/70">Total Distance</p>
              <p className="mt-1 font-display text-xl font-bold">{formatDistance(stats.distance)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-white/70">Est. Duration</p>
              <p className="mt-1 font-display text-xl font-bold">{formatDuration(Math.round(stats.time / 60))}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-white/70">Stops</p>
              <p className="mt-1 font-display text-xl font-bold">{stops.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Map + Stop Order & Dispatch Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Google Map View (7 cols) */}
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-soft dark:border-white/10">
            <LiveMap
              center={warehouse?.location || stops[0]?.location || { lat: 28.4595, lng: 77.0266 }}
              height={520}
              points={[
                ...(warehouse?.location
                  ? [{ id: 'warehouse', lat: warehouse.location.lat, lng: warehouse.location.lng, label: warehouse.name || 'Warehouse', type: 'warehouse' }]
                  : []),
                ...stops.map((s, idx) => ({
                  id: s.id || `st_${idx}`,
                  lat: s.lat ?? s.location?.lat,
                  lng: s.lng ?? s.location?.lng,
                  label: s.customer || s.name,
                  number: idx + 1,
                  type: 'customer',
                  address: s.address,
                  eta: s.arrivalTime,
                })),
              ]}
              route={routePoints}
            />
          </div>
          <p className="text-xs text-slate-400">
            💡 <em>Click any stop pin on the Google Map to view customer address and delivery order details.</em>
          </p>
        </div>

        {/* Right: Stop Sequence, Reorder & Dispatch (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          {/* Dispatch Settings Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-slate-900">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Assign & Deploy Route
            </h3>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Select Field Driver
                </label>
                <Select
                  value={selectedDriverId}
                  onChange={(e) => setSelectedDriverId(e.target.value)}
                  options={(drivers || []).map((d) => ({
                    value: d.id,
                    label: `${d.name} (${d.vehicle || 'Van'} · ${d.plate || 'Active'})`,
                  }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Scheduled Delivery Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2 text-xs text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </div>

              <div className="pt-2">
                <Button
                  fullWidth
                  size="md"
                  onClick={handleSaveAndAssign}
                  loading={isSaving}
                  icon={Save}
                >
                  Save & Assign Route
                </Button>
              </div>
            </div>
          </div>

          {/* Ordered Stop Sequence with Manual Override */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Stop Sequence
                </h3>
                <p className="text-xs text-slate-400">
                  {isManual ? 'Manual adjustments detected' : 'Optimized visiting sequence'}
                </p>
              </div>
              {isManual && (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={handleRecalculate}
                  loading={isRecalculating}
                  icon={RotateCcw}
                >
                  Recalculate Path
                </Button>
              )}
            </div>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {/* Origin / Start */}
              <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-2.5 text-xs">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary font-bold text-white">
                  🏭
                </div>
                <div className="flex-1">
                  <p className="font-bold text-primary">{warehouse?.name || 'Warehouse / Hub'}</p>
                  <p className="text-[11px] text-slate-400">Route Origin (Start)</p>
                </div>
              </div>

              {/* Stops list */}
              {stops.map((stop, index) => (
                <div
                  key={stop.id || index}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition-colors hover:bg-slate-50 dark:border-white/5 dark:hover:bg-white/5"
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-white">
                      {index + 1}
                    </span>
                    <div className="truncate">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                        {stop.customer || stop.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">{stop.address}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Badge
                      color={
                        stop.priority === 'urgent'
                          ? 'danger'
                          : stop.priority === 'high'
                          ? 'warning'
                          : 'default'
                      }
                      size="sm"
                    >
                      {stop.priority || 'Normal'}
                    </Badge>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveStop(index, -1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-white/10"
                      title="Move Up"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={index === stops.length - 1}
                      onClick={() => handleMoveStop(index, 1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-white/10"
                      title="Move Down"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                </div>
              ))}

              {/* End / Return */}
              {optimizationResult?.returnToDepot && (
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2 text-xs dark:bg-white/5">
                  <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    🏁
                  </div>
                  <p className="text-slate-500">Return to {warehouse?.name || 'Warehouse'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
