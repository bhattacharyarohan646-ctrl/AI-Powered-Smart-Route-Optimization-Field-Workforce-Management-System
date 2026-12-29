import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Route,
  Star,
  Navigation,
  TrendingUp,
  Zap,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import { useDriverStats, useDriverTasks } from '../../hooks/query';
import { useOptimizationStops, useWarehouse } from '../../hooks/query';
import { useOptimization } from '../../hooks/useOptimization';
import { useAuth } from '../../context/AuthContext';
import { getGreeting, formatDuration } from '../../utils/formatters';
import { OPTIMIZATION_MODES } from '../../constants/optimization';

/**
 * Driver dashboard — includes AI ETA and remaining route metrics.
 */
export default function DriverDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: stats, isLoading } = useDriverStats();
  const { data: tasks, isLoading: tasksLoading } = useDriverTasks();
  const { data: stops } = useOptimizationStops();
  const { data: warehouse } = useWarehouse();
  const { data: optimized } = useOptimization();

  const remaining = tasks?.filter((t) => t.status === 'pending') || [];
  const ordered = optimized?.stops?.length ? optimized.stops : (stops || tasks || []);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${user?.name?.split(' ')[0]}`}
        subtitle="Here's your AI-optimized schedule for today"
        actions={
          <Button onClick={() => navigate('/driver/navigation')} icon={Navigation}>
            Start Navigation
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Tasks Today" value={stats?.tasksToday ?? '—'} icon={Package} color="primary" loading={isLoading} />
        <StatCard title="Completed" value={stats?.completed ?? '—'} icon={CheckCircle2} color="success" loading={isLoading} />
        <StatCard title="Distance Today" value={stats ? `${stats.distanceToday} km` : '—'} icon={Route} color="secondary" loading={isLoading} />
        <StatCard title="Efficiency" value={stats ? `${stats.efficiency}%` : '—'} icon={TrendingUp} color="warning" trend={2.5} loading={isLoading} />
      </div>

      {/* AI Route summary */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-primary/10 p-5">
        <div className="bg-grid absolute inset-0 opacity-10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-primary text-white">
              <Zap size={20} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">AI Optimized Route</p>
              <p className="text-xs text-slate-400">
                {ordered.length} stops · TSP optimized · {optimized?.solver || 'balanced'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="font-display text-lg font-bold text-primary">
                {optimized ? formatDuration(Math.round(optimized.totalTime / 60)) : '—'}
              </p>
              <p className="text-xs text-slate-400">Est. Duration</p>
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-bold text-secondary">
                {optimized ? `${optimized.totalDistance.toFixed(1)} km` : '—'}
              </p>
              <p className="text-xs text-slate-400">Total Distance</p>
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-bold text-success">
                {optimized ? optimized.eta.pendingStops : '—'}
              </p>
              <p className="text-xs text-slate-400">ETA Stops</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's route progress */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Route"
            subtitle="Progress on all stops"
            action={<Badge color="primary" dot>On Time</Badge>}
          />

          {/* Next stop highlight */}
          <div className="mb-5 rounded-xl bg-gradient-primary p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-white/70">Next Stop</p>
                <h3 className="mt-1 font-display text-lg font-bold">{stats?.nextStop?.customer}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-white/80">
                  <MapPin size={14} /> {stats?.nextStop?.address}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block rounded-lg bg-white/20 px-3 py-1.5 text-sm font-semibold backdrop-blur-sm">
                  ETA {stats?.nextStop?.eta}
                </span>
                <p className="mt-1 text-xs text-white/70">{stats?.nextStop?.type}</p>
              </div>
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {stats?.completed}/{stats?.tasksToday} completed
            </span>
            <span className="text-sm font-medium text-primary">{stats ? Math.round((stats.completed / stats.tasksToday) * 100) : 0}%</span>
          </div>
          <ProgressBar value={stats ? (stats.completed / stats.tasksToday) * 100 : 0} color="primary" />

          {/* Task list */}
          <div className="mt-6 space-y-2">
            {tasksLoading
              ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)
              : ordered.slice(0, 5).map((task, i) => (
                  <motion.div
                    key={task.id || i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          task.status === 'completed'
                            ? 'bg-success/10 text-success'
                            : 'bg-gradient-primary/15 text-primary'
                        }`}
                      >
                        <CheckCircle2 size={16} />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-800 dark:text-white">{task.name || task.customer}</p>
                        <p className="text-xs text-slate-400">{task.type || task.priority || 'delivery'} · {task.etaMinutes ? `${task.etaMinutes} min` : (task.time || 'ETA')}</p>
                      </div>
                    </div>
                    <Badge color={task.status === 'completed' ? 'success' : task.priority === 'urgent' ? 'danger' : 'default'}>
                      {task.status ? task.status.replace('_', ' ') : (task.priority || 'pending')}
                    </Badge>
                  </motion.div>
                ))}
          </div>
        </Card>

        {/* Stats side */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Performance" subtitle="This week" />
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-500">Rating</span>
                  <span className="flex items-center gap-1 font-medium text-slate-800 dark:text-white">
                    <Star size={14} className="fill-warning text-warning" /> {stats?.rating}
                  </span>
                </div>
                <ProgressBar value={(stats?.rating ?? 0) * 20} color="warning" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-500">On-Time</span>
                  <span className="font-medium text-slate-800 dark:text-white">{stats?.onTimeRate}%</span>
                </div>
                <ProgressBar value={stats?.onTimeRate} color="success" />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Remaining" subtitle="Stops left today" />
            <div className="space-y-3">
              {remaining.map((t) => (
                <div key={t.id} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-300">{t.customer}</span>
                  <span className="flex items-center gap-1 text-xs text-slate-400"><Clock size={12} /> {t.time}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
