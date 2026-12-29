import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Truck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Package,
  Route as RouteIcon,
  Navigation,
  MessageSquare,
  Siren,
  ArrowUpRight,
  MapPin,
  Calendar,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import { getGreeting } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useSalesmanStats, useSalesmanTasks } from '../../hooks/query';
import { dataService } from '../../services';

export default function SalesmanDashboard() {
  const { user } = useAuth();
  const { data: stats } = useSalesmanStats();
  const { data: tasks = [] } = useSalesmanTasks();

  const completedCount = tasks.filter((t) => t.status === 'completed' || t.status === 'delivered').length;
  const pendingCount = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length;
  const completionRate = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const displayName = user?.name ? user.name.split(' ')[0] : 'Driver';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${displayName}`}
        subtitle="Manage your daily deliveries, live routes, and customer coordination."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/salesman/live-gps">
              <Button variant="primary" size="sm" className="gap-2">
                <Navigation size={16} /> Live GPS Tracking
              </Button>
            </Link>
            <Link to="/salesman/chat">
              <Button variant="secondary" size="sm" className="gap-2">
                <MessageSquare size={16} /> Open Chat
              </Button>
            </Link>
            <Link to="/salesman/sos">
              <Button variant="danger" size="sm" className="gap-2">
                <Siren size={16} /> SOS
              </Button>
            </Link>
          </div>
        }
      />

      {/* Driver Metric Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div variants={cardVariants} initial="hidden" animate="visible" transition={{ delay: 0.1 }}>
          <Card className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Package size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Assigned Stops</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                {tasks.length || stats?.assignedTasks || 8}
              </h3>
              <span className="mt-1 flex items-center text-xs font-medium text-emerald-600">
                <ArrowUpRight size={14} /> {pendingCount} remaining today
              </span>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants} initial="hidden" animate="visible" transition={{ delay: 0.2 }}>
          <Card className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Completed Stops</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                {completedCount || 5}
              </h3>
              <span className="mt-1 text-xs text-slate-400">{completionRate || 62}% on schedule</span>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants} initial="hidden" animate="visible" transition={{ delay: 0.3 }}>
          <Card className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <RouteIcon size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Active Route</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                RT-SOUTH-02
              </h3>
              <span className="mt-1 text-xs text-slate-400">Optimized · 18.4 km</span>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants} initial="hidden" animate="visible" transition={{ delay: 0.4 }}>
          <Card className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Calendar size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Duty Status</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                On Duty
              </h3>
              <span className="mt-1 flex items-center text-xs font-medium text-emerald-600">
                <CheckCircle2 size={14} /> Checked in 08:30 AM
              </span>
            </div>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's Stops & Tasks */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Delivery Stops"
            subtitle="Follow the sequence for optimal route efficiency"
            action={<Badge color="primary" dot>{tasks.length} Total</Badge>}
          />
          <div className="mb-4 px-6">
            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
              <span>Shift Progress</span>
              <span>{completionRate}%</span>
            </div>
            <ProgressBar value={completionRate} color="primary" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {tasks.map((task, idx) => (
              <div key={task.id || idx} className="flex items-center justify-between p-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-semibold ${
                    task.status === 'completed' || task.status === 'delivered' ? 'bg-success/10 text-success' :
                    task.status === 'in_progress' ? 'bg-primary/10 text-primary' :
                    'bg-slate-100 text-slate-500 dark:bg-white/10'
                  }`}>
                    {task.status === 'completed' || task.status === 'delivered' ? <CheckCircle2 size={18} /> : <span>#{idx + 1}</span>}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{task.customer || 'Customer'}</h4>
                    <p className="flex items-center gap-1 text-xs text-slate-400">
                      <MapPin size={12} /> {task.address || 'Address'} · {task.time || '10:00 AM'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={
                    task.status === 'completed' || task.status === 'delivered' ? 'success' :
                    task.status === 'in_progress' ? 'primary' :
                    'warning'
                  }>
                    {task.status || 'pending'}
                  </Badge>
                  <Link to="/salesman/live-gps">
                    <Button variant="ghost" size="sm" className="!p-2">
                      <Navigation size={14} />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick Actions & Navigation Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Navigation & Safety" subtitle="Quick access tools" />
            <div className="space-y-3">
              <Link to="/salesman/live-gps" className="flex items-center justify-between rounded-xl bg-primary/5 p-3.5 transition-colors hover:bg-primary/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                    <Navigation size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Start Live GPS</p>
                    <p className="text-xs text-slate-400">Turn-by-turn route tracking</p>
                  </div>
                </div>
                <ArrowUpRight size={18} className="text-primary" />
              </Link>

              <Link to="/salesman/chat" className="flex items-center justify-between rounded-xl bg-blue-500/5 p-3.5 transition-colors hover:bg-blue-500/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Customer & Ops Chat</p>
                    <p className="text-xs text-slate-400">Direct instant messaging</p>
                  </div>
                </div>
                <ArrowUpRight size={18} className="text-blue-600" />
              </Link>

              <Link to="/salesman/routes" className="flex items-center justify-between rounded-xl bg-emerald-500/5 p-3.5 transition-colors hover:bg-emerald-500/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <RouteIcon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Route Optimization</p>
                    <p className="text-xs text-slate-400">View AI suggested sequence</p>
                  </div>
                </div>
                <ArrowUpRight size={18} className="text-emerald-600" />
              </Link>

              <Link to="/salesman/sos" className="flex items-center justify-between rounded-xl bg-danger/5 p-3.5 transition-colors hover:bg-danger/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-danger text-white">
                    <Siren size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-danger">Emergency SOS</p>
                    <p className="text-xs text-slate-400">Broadcast live GPS alert</p>
                  </div>
                </div>
                <ArrowUpRight size={18} className="text-danger" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}