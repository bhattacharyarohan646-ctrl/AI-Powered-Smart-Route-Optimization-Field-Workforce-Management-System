import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Route as RouteIcon, MapPin, Clock, Car, ChevronRight, Zap } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Avatar from '../../components/ui/Avatar';
import { useDriverTasks, useRoutes } from '../../hooks/query';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { formatTime } from '../../utils/formatters';
import { useOptimizationStops, useWarehouse } from '../../hooks/query';
import { useOptimization } from '../../hooks/useOptimization';
import { OPTIMIZATION_MODES } from '../../constants/optimization';

/**
 * Driver's assigned routes — shows the AI-optimized stop order with ETAs.
 */
export default function DriverRoutes() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: tasks, isLoading } = useDriverTasks();
  const { data: routes } = useRoutes();
  const { data: stops } = useOptimizationStops();
  const { data: warehouse } = useWarehouse();
  const { data: optimized } = useOptimization();

  // Find the driver's active assigned route
  const activeRoute = useMemo(() => {
    return (
      (routes || []).find((r) => r.driverId === user?.id || r.driverId === user?.uid || r.status === 'in_progress' || r.status === 'assigned') ||
      routes?.[0]
    );
  }, [routes, user]);

  // Compute the exact optimized ordering for the driver's stops
  const optimizedStops = useMemo(() => {
    if (activeRoute?.stopOrder?.length) return activeRoute.stopOrder;
    if (tasks?.length) return tasks;
    if (optimized?.stops?.length) return optimized.stops;
    if (stops?.length) return stops;
    return [];
  }, [activeRoute, tasks, optimized, stops]);

  const completedCount = (tasks || []).filter((t) => t.status === 'completed').length;
  const progressPercent = optimizedStops.length ? Math.round((completedCount / optimizedStops.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Routes"
        subtitle={`AI-optimized route for ${user?.name}`}
        actions={<Badge color="primary" dot>Live</Badge>}
      />

      {/* Current route */}
      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-primary text-white shadow-glow">
              <RouteIcon size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {activeRoute?.code || activeRoute?.id || 'RT-2024-091'}
                </h3>
                <Badge color={activeRoute?.status === 'completed' ? 'success' : 'primary'} dot>
                  {activeRoute?.status ? activeRoute.status.replace('_', ' ') : 'Active'}
                </Badge>
                <Badge color="secondary"><Zap size={12} /> {activeRoute?.optimizationType || 'AI Optimized'}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {activeRoute?.name || 'Downtown Delivery Loop'} · {optimizedStops.length} stops · TSP shortest path
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{user?.name}</p>
              <p className="flex items-center gap-1 text-xs text-slate-400"><Car size={14} /> Tata Ace Gold</p>
            </div>
            <Button onClick={() => navigate('/driver/navigation')}>Navigate</Button>
          </div>
        </div>
      </Card>

      {/* Stops */}
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Optimized Route Stops</h2>
        <div className="w-40">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Progress</span>
            <span className="font-medium text-slate-600 dark:text-slate-300">{completedCount}/{optimizedStops.length}</span>
          </div>
          <ProgressBar value={progressPercent} />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}</div>
      ) : (
        <div className="space-y-3">
          {optimizedStops.map((t, i) => (
            <motion.div key={t.id || i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card hover className="p-4">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      t.status === 'completed'
                        ? 'bg-success text-white'
                        : 'bg-gradient-primary text-white'
                    }`}>
                      {i + 1}
                    </span>
                    {i < optimizedStops.length - 1 && <div className="h-8 w-px bg-slate-200 dark:bg-white/10" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-800 dark:text-white">{t.name || t.customer}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-400"><MapPin size={12} /> {t.address}</p>
                  </div>
                  <Badge color={t.priority === 'urgent' ? 'danger' : t.priority === 'vip' ? 'secondary' : t.priority === 'high' ? 'warning' : 'default'}>
                    {t.priority || 'medium'}
                  </Badge>
                  <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex dark:text-slate-400">
                    <Clock size={14} /> {t.etaMinutes ? `${t.etaMinutes} min` : (t.time || 'ETA')}
                  </div>
                  <ChevronRight size={18} className="text-slate-300" />
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
