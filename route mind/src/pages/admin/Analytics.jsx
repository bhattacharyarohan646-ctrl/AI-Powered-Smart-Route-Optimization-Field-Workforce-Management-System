import { useMemo } from 'react';
import {
  DollarSign,
  Package,
  Clock,
  Truck,
  Download,
  Route as RouteIcon,
  Fuel,
  BrainCircuit,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import FilterPanel from '../../components/ui/FilterPanel';
import { AreaChart, LineChart, BarChart, PieChart, Heatmap } from '../../components/charts';
import { useAdminStats, useOptimizationSummary, useAnalyticsData } from '../../hooks/query';
import { useFilters } from '../../hooks';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/formatters';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Comprehensive analytics with reusable charts, heatmap and filters.
 */
export default function Analytics() {
  const { data: stats, isLoading } = useAdminStats();
  const { data: opt } = useOptimizationSummary();
  const { data: analytics } = useAnalyticsData();
  const { filters, setFilter, resetFilters, activeCount } = useFilters({ driver: '' });

  const driverOptions = (analytics?.heatmap || []).map((r) => ({ value: r.label, label: r.label }));

  const heatmapRows = useMemo(() => {
    const rows = analytics?.heatmap || [];
    return filters.driver ? rows.filter((r) => r.label === filters.driver) : rows;
  }, [analytics, filters.driver]);

  const productivity = useMemo(() => {
    const rows = analytics?.driverProductivity || [];
    return filters.driver ? rows.filter((r) => r.label === filters.driver) : rows;
  }, [analytics, filters.driver]);

  const weeklyRevenue = (stats?.weeklyRevenue || []).map((d) => ({ label: d.day, value: d.value }));
  const weeklyDeliveries = (stats?.weeklyDeliveries || []).map((v, i) => ({
    label: DAYS[i % 7] || `Day ${i + 1}`,
    value: v,
  }));
  const statusDistribution = [
    { label: 'Completed', value: stats?.statusDistribution?.completed || 0, color: '#22c55e' },
    { label: 'In Progress', value: stats?.statusDistribution?.inProgress || 0, color: '#6366f1' },
    { label: 'Pending', value: stats?.statusDistribution?.pending || 0, color: '#f59e0b' },
    { label: 'Delayed', value: stats?.statusDistribution?.delayed || 0, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Comprehensive performance metrics and trends"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <FilterPanel
              filters={filters}
              onChange={setFilter}
              onReset={resetFilters}
              options={{ drivers: driverOptions }}
              activeCount={activeCount}
              label="Analytics Filters"
            />
            <Button variant="secondary" icon={Download}>Export Report</Button>
          </div>
        }
      />

      <div className="rounded-xl bg-primary/10 px-4 py-3 text-xs text-primary dark:bg-primary/5">
        The driver filter narrows the Weekly Driver Heatmap and Driver Productivity charts. Date, status and priority filters are available in the panel.
      </div>

      {/* Core stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Revenue" value={formatCurrency(35200)} icon={DollarSign} trend={12.5} color="success" loading={isLoading} />
        <StatCard title="Deliveries" value={stats?.totalDeliveries ?? '—'} icon={Package} trend={8.2} color="primary" loading={isLoading} />
        <StatCard title="Avg. Route Time" value="3.2h" icon={Clock} trend={-4.1} color="warning" loading={isLoading} />
        <StatCard title="Fleet Utilization" value="87%" icon={Truck} trend={5.3} color="secondary" loading={isLoading} />
      </div>

      {/* AI optimization KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Distance Saved" value={formatDistance(opt?.totalDistanceSaved)} icon={RouteIcon} color="success" />
        <StatCard title="Fuel Saved" value={`${opt?.totalFuelSaved?.toFixed(1) ?? 0} L`} icon={Fuel} color="warning" />
        <StatCard title="Time Saved" value={formatDuration(Math.round((opt?.totalTimeSaved ?? 0) / 60))} icon={Clock} color="primary" />
        <StatCard title="Optimized Routes" value={opt?.totalOptimizations ?? 0} icon={BrainCircuit} color="secondary" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue Overview" subtitle="Last 7 days · Area chart" />
          <AreaChart data={weeklyRevenue} height={260} color="#6366f1" loading={isLoading} />
        </Card>
        <Card>
          <CardHeader title="Delivery Status" subtitle="Today · Donut chart" />
          <PieChart data={statusDistribution} height={260} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Delivery Trend" subtitle="12-week volume · Line chart" />
          <LineChart data={analytics?.deliveryTrend || []} height={260} color="#a855f7" loading={isLoading} />
        </Card>
        <Card>
          <CardHeader title="Fleet Mix" subtitle="Active vehicles by type" />
          <PieChart data={analytics?.fleetMix || []} height={260} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Weekly Driver Heatmap"
            subtitle="Deliveries per driver per day"
            action={<Badge color="primary" dot>{filters.driver || 'All drivers'}</Badge>}
          />
          <Heatmap data={heatmapRows} columns={analytics?.heatmapColumns} height={260} loading={isLoading} />
        </Card>
        <Card>
          <CardHeader title="Driver Productivity" subtitle="Weekly deliveries per driver" />
          <BarChart data={productivity} height={260} loading={isLoading} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Zone Delivery Volume" subtitle="By operating region" />
          <BarChart data={analytics?.regionDeliveryVolume || []} height={240} loading={isLoading} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Weekly Deliveries" subtitle="Day-of-week performance" />
          <BarChart data={weeklyDeliveries} height={240} loading={isLoading} showValues />
        </Card>
      </div>
    </div>
  );
}