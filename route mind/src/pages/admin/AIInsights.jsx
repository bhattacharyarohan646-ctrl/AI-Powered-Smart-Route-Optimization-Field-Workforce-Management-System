import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BrainCircuit,
  Sparkles,
  TrendingUp,
  Zap,
  AlertTriangle,
  ArrowRight,
  Cloud,
  DollarSign,
  Route as RouteIcon,
  MapPin,
  RefreshCw,
  CheckCircle2,
  Fuel,
  Clock,
  Truck,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import Select from '../../components/ui/Select';
import { useAIInsights } from '../../hooks/query';
import { useOptimization } from '../../hooks/useOptimization';
import { useOptimizationStops, useWarehouse, useDrivers } from '../../hooks/query';
import { timeAgo, formatDuration, formatDistance } from '../../utils/formatters';
import { OPTIMIZATION_MODES } from '../../constants/optimization';

const insightConfig = {
  optimization: { icon: Zap, color: 'text-primary bg-primary/10', badge: 'Optimization' },
  prediction: { icon: Cloud, color: 'text-warning bg-warning/10', badge: 'Prediction' },
  efficiency: { icon: TrendingUp, color: 'text-success bg-success/10', badge: 'Efficiency' },
  cost: { icon: DollarSign, color: 'text-secondary bg-secondary/10', badge: 'Cost' },
  forecast: { icon: BrainCircuit, color: 'text-primary bg-primary/10', badge: 'Forecast' },
};

const impactColor = {
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'default',
};

const modeOptions = Object.entries(OPTIMIZATION_MODES).map(([key, value]) => ({
  value,
  label: key.replace('_', ' ').charAt(0).toUpperCase() + key.replace('_', ' ').slice(1),
}));

/**
 * AI Insights page — now powered by the live RouteMind AI optimization engine.
 */
export default function AIInsights() {
  const { data: insights, isLoading } = useAIInsights();
  const { data: stops } = useOptimizationStops();
  const { data: warehouse } = useWarehouse();
  const { data: drivers } = useDrivers();
  const { data, loading, error, run, reset } = useOptimization();
  const [mode, setMode] = useState(OPTIMIZATION_MODES.BALANCED);

  const handleOptimize = async () => {
    await run({
      stops: stops || [],
      warehouse,
      drivers: drivers || [],
      mode,
    });
  };

  const analytics = data?.analytics;
  const orderedStops = data?.stops || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Insights"
        subtitle="Intelligent optimization powered by the RouteMind AI engine"
        actions={
          <Badge color="primary"><Sparkles size={14} /> AI Powered</Badge>
        }
      />

      {/* Hero callout — live engine */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-primary p-6 text-white">
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold">AI Route Optimization Engine</h2>
            <p className="mt-1 text-sm text-white/80">
              TSP optimization live · {data ? `${orderedStops.length} stops optimized` : 'Pick a mode and optimize a route'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-44">
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                options={modeOptions}
                className="bg-white/10 text-white [&_option]:text-slate-900"
              />
            </div>
            <Button
              variant="secondary"
              onClick={handleOptimize}
              disabled={loading}
              icon={loading ? RefreshCw : Zap}
            >
              {loading ? 'Optimizing...' : 'Run Optimization'}
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertTriangle size={16} className="mr-2 inline" /> {error}
        </div>
      )}

      {/* Optimization results */}
      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Distance Saved" value={formatDistance(analytics?.distanceSaved)} icon={RouteIcon} color="success" />
            <StatCard title="Fuel Saved" value={`${analytics?.fuelSaved?.toFixed(2) ?? 0} L`} icon={Fuel} color="warning" />
            <StatCard title="Time Saved" value={formatDuration((analytics?.timeSaved ?? 0) / 60)} icon={Clock} color="primary" />
            <StatCard title="Optimization" value={`${analytics?.optimizationPct?.toFixed(1) ?? 0}%`} icon={TrendingUp} color="secondary" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Ordered stops */}
            <Card>
              <CardHeader
                title="Optimized Stop Order"
                subtitle={`${orderedStops.length} stops · solver: ${data.solver}`}
                action={<Badge color="success" dot>Optimized</Badge>}
              />
              <div className="space-y-2">
                {orderedStops.map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-white/5"
                  >
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-primary text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{s.name}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin size={11} /> {s.address}
                      </p>
                    </div>
                    <Badge color={s.priority === 'urgent' ? 'danger' : s.priority === 'vip' ? 'secondary' : s.priority === 'high' ? 'warning' : 'default'}>
                      {s.priority}
                    </Badge>
                  </motion.div>
                ))}
              </div>
            </Card>

            {/* Driver + ETA + rationale */}
            <div className="space-y-6">
              <Card>
                <CardHeader title="AI Driver Assignment" subtitle="Best driver chosen by weighted scoring" action={<Truck className="text-primary" size={18} />} />
                {data.driver ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10">
                        <Truck className="text-secondary" size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 dark:text-white">{data.driver.name}</p>
                        <p className="text-xs text-slate-400">{data.driver.vehicle} · ⭐ {data.driver.rating}</p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-primary/5 p-3 text-sm text-slate-600 dark:text-slate-300">
                      <span className="font-medium text-primary">AI rationale:</span> {data.driverRationale}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">No drivers available.</p>
                )}
              </Card>

              <Card>
                <CardHeader title="Route Summary" subtitle="Optimized route metrics" />
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Total Distance</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{formatDistance(data.totalDistance)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Total Duration</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{formatDuration(data.totalTime / 60)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Completed / Pending</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{data.eta.completedStops} / {data.eta.pendingStops}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Matrix Source</span>
                    <span className="font-semibold text-slate-800 dark:text-white capitalize">{data.matrixSource}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* Insight cards */}
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24 w-full" />)}</div>
      ) : insights?.length === 0 ? (
        <EmptyState icon={BrainCircuit} title="No insights yet" />
      ) : (
        <>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Recommendations</h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {insights.map((insight, i) => {
              const config = insightConfig[insight.type] || insightConfig.optimization;
              return (
                <motion.div key={insight.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card hover className="p-5">
                    <div className="flex items-start justify-between">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${config.color}`}>
                        <config.icon size={20} />
                      </div>
                      <Badge color={impactColor[insight.impact]} dot>
                        {insight.impact} Impact
                      </Badge>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {insight.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{insight.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5">
                      <span className="text-xs text-slate-400">{timeAgo(insight.createdAt)}</span>
                      <Button variant="ghost" size="sm">
                        {insight.action} <ArrowRight size={14} />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {/* Engine architecture note */}
      <Card>
        <CardHeader title="Optimization Engine" subtitle="TSP + metaheuristics" action={<CheckCircle2 className="text-success" size={18} />} />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          The RouteMind AI engine uses Google OR-Tools-compatible TSP solving via a pluggable
          solver adapter (nearest-neighbor + 2-opt + simulated annealing). Vehicle Routing Problem
          (VRP) and Genetic Algorithm solvers can be added without refactoring.
        </p>
      </Card>
    </div>
  );
}
