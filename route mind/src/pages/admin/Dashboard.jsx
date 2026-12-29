import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Truck,
  Package,
  TrendingUp,
  Route,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MapPin,
  BrainCircuit,
  Fuel,
  Route as RouteIcon,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Avatar from '../../components/ui/Avatar';
import { useAdminStats } from '../../hooks/query';
import { useDrivers } from '../../hooks/query';
import { useRoutes } from '../../hooks/query';
import { useOptimizationSummary } from '../../hooks/query';
import { useDriverLocations } from '../../hooks';
import { useWarehouse } from '../../hooks/query';
import LiveMap from '../../components/maps/LiveMap';
import { useAuth } from '../../context/AuthContext';
import { getGreeting, formatDistance, formatDuration } from '../../utils/formatters';
import { STATUS } from '../../constants/status';

/**
 * Admin dashboard
 */
export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: stats, isLoading } = useAdminStats();
  const { data: drivers, isLoading: driversLoading } = useDrivers();
  const { data: routes, isLoading: routesLoading } = useRoutes();
  const { data: optSummary } = useOptimizationSummary();

const activeDrivers = drivers?.filter((d) => d.status === STATUS.ON_TRIP).slice(0, 4) || [];
  const { driversWithLocation, count: liveDriverCount } = useDriverLocations();
  const { data: warehouse } = useWarehouse();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${user?.name ? user.name.split(' ')[0] : 'Admin'}`}
        subtitle="Here's what's happening across your operations today."
        actions={
          <Button onClick={() => navigate('/admin/ai-insights')} icon={BrainCircuit}>
            AI Insights
          </Button>
        }
      />

      {/* AI Optimization summary */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-primary/10 p-5">
        <div className="bg-grid absolute inset-0 opacity-10" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary text-white shadow-glow">
              <RouteIcon size={22} />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                AI Route Optimization
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {optSummary?.totalOptimizations ?? 0} routes optimized · {optSummary?.totalStops ?? 0} stops
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="font-display text-xl font-bold text-success">{formatDistance(optSummary?.totalDistanceSaved)}</p>
              <p className="text-xs text-slate-400">Distance Saved</p>
            </div>
            <div className="text-center">
              <p className="font-display text-xl font-bold text-warning">{(Number(optSummary?.totalFuelSaved) || 0).toFixed(1)} L</p>
              <p className="text-xs text-slate-400">Fuel Saved</p>
            </div>
            <div className="text-center">
              <p className="font-display text-xl font-bold text-primary">{formatDuration(Math.round((optSummary?.totalTimeSaved ?? 0) / 60))}</p>
              <p className="text-xs text-slate-400">Time Saved</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Drivers"
          value={stats?.totalDrivers ?? '—'}
          icon={Users}
          trend={4.2}
          color="primary"
          loading={isLoading}
          index={0}
        />
        <StatCard
          title="Deliveries Today"
          value={stats?.deliveriesToday ?? '—'}
          icon={Package}
          trend={8.5}
          color="success"
          loading={isLoading}
          index={1}
        />
        <StatCard
          title="Active Routes"
          value={stats?.activeRoutes ?? '—'}
          icon={Route}
          trend={2.1}
          color="secondary"
          loading={isLoading}
          index={2}
        />
        <StatCard
          title="On-Time Rate"
          value={stats ? `${stats.onTimeRate}%` : '—'}
          icon={TrendingUp}
          trend={1.3}
          color="warning"
          loading={isLoading}
          index={3}
        />
</div>

      {/* Live Fleet Map */}
      <Card className="relative overflow-hidden">
        <CardHeader
          title="Live Fleet Map"
          subtitle={`${liveDriverCount} drivers broadcasting live location`}
          action={<Badge color="success" dot>Live</Badge>}
        />
        <LiveMap
          center={warehouse?.location || { lat: 30.2502, lng: -97.7502 }}
          height={380}
          drivers={driversWithLocation}
          points={
            warehouse?.location
              ? [{ id: warehouse.id, lat: warehouse.location.lat, lng: warehouse.location.lng, label: 'Warehouse', type: 'warehouse' }]
              : []
          }
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Live routes */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Live Routes"
            subtitle="Real-time status of active routes"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/routes')}>
                View all
              </Button>
            }
          />
          <div className="space-y-4">
            {routesLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-16 w-full" />
                ))
              : routes?.slice(0, 5).map((route, i) => (
                  <motion.div
                    key={route.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-primary/30 hover:bg-slate-50 dark:border-white/5 dark:hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                        <Route className="text-primary" size={18} />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 dark:text-white">{route.name}</p>
                        <p className="text-xs text-slate-400">
                          {route.driver?.name || 'Unassigned'} · {route.stops} stops
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="hidden w-24 sm:block">
                        <ProgressBar
                          value={(route.completedStops / route.stops) * 100}
                          size="sm"
                        />
                      </div>
                      <Badge status={route.status} dot />
                    </div>
                  </motion.div>
                ))}
          </div>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader
            title="Alerts"
            subtitle="Needs attention"
            action={<AlertTriangle className="text-warning" size={20} />}
          />
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl bg-danger/5 p-3">
              <AlertTriangle className="mt-0.5 text-danger" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-white">
                  {stats?.alerts?.critical} critical delay
                </p>
                <p className="text-xs text-slate-500">Route RT-2024-094 is significantly delayed</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-warning/5 p-3">
              <Clock className="mt-0.5 text-warning" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-white">
                  {stats?.alerts?.atRisk} routes at risk
                </p>
                <p className="text-xs text-slate-500">Weather may impact afternoon deliveries</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-3">
              <CheckCircle2 className="mt-0.5 text-primary" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-white">
                  {stats?.alerts?.delayed} recent completions
                </p>
                <p className="text-xs text-slate-500">All within expected time slots</p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate('/admin/ai-insights')}
            >
              <BrainCircuit size={16} />
              View AI Recommendations
            </Button>
          </div>
        </Card>
      </div>

      {/* Drivers + Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Active Drivers"
            subtitle="Currently on the road"
            action={<Button variant="ghost" size="sm" onClick={() => navigate('/admin/drivers')}>View all</Button>}
          />
          <div className="space-y-3">
            {driversLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-16 w-full" />
                ))
              : activeDrivers.map((driver, i) => (
                  <motion.div
                    key={driver.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={driver.name} size="sm" status="online" />
                      <div>
                        <p className="text-sm font-medium text-slate-800 dark:text-white">{driver.name}</p>
                        <p className="text-xs text-slate-400">{driver.plate} · ⭐ {driver.rating}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin size={14} className="text-primary" />
                        {driver.currentRoute || 'Live'}
                      </span>
                    </div>
                  </motion.div>
                ))}
          </div>
        </Card>

        {/* Performance */}
        <Card>
          <CardHeader
            title="Performance"
            subtitle="This week"
            action={<ArrowUpRight className="text-success" size={18} />}
          />
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Route Efficiency</span>
                <span className="font-medium text-slate-800 dark:text-white">{stats?.routeEfficiency}%</span>
              </div>
              <ProgressBar value={stats?.routeEfficiency} color="primary" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">On-Time Delivery</span>
                <span className="font-medium text-slate-800 dark:text-white">{stats?.onTimeRate}%</span>
              </div>
              <ProgressBar value={stats?.onTimeRate} color="success" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Fuel Savings</span>
                <span className="font-medium text-slate-800 dark:text-white">{stats?.fuelCostSaving}%</span>
              </div>
              <ProgressBar value={stats?.fuelCostSaving} color="warning" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
