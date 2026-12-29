import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Star, Truck, ClipboardList } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import { useToast } from '../../context/ToastContext';
import { useTasksLive, useDeliveriesLive } from '../../hooks/liveQueries';
import * as fleet from '../../services/fleetService';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { aiService, dataService } from '../../services';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function DriverDetail() {
  const { driverId } = useParams();
  const toast = useToast();
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const { data: tasks } = useTasksLive(null);
  const { data: deliveries } = useDeliveriesLive([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (isFirebaseConfigured) setDriver(await firestoreService.getById('salesmen', driverId));
        if (!driver && !isFirebaseConfigured) setDriver((dataService.salesmen()||[]).find((d)=>d.id===driverId) || null);
      } finally { setLoading(false); }
    })();
  }, [driverId]); // eslint-disable-line

  const mine = deliveries.filter((d) => d.driverId === driverId);
  const myTasks = tasks.filter((t) => t.driverId === driverId);
  const delivered = mine.filter((d) => d.status === 'delivered');
  const revenue = mine.filter((d)=>d.status==='delivered').reduce((s,d)=>s+Number(d.amount||0),0);
  const perf = driver ? aiService.salesmanPerformance({ ...driver, deliveriesCompleted: delivered.length, rating: driver.rating ?? 4.5 }) : null;

  const toggleActive = async () => {
    try {
      await firestoreService.update('users', driverId, { active: !(driver?.active ?? true) });
      toast.success(driver?.active === false ? 'Driver reactivated' : 'Driver deactivated');
      setDriver({ ...driver, active: !(driver?.active ?? true) });
    } catch (e) { toast.error(e.message); }
  };

  if (!loading && !driver) return <EmptyState icon={Truck} title="Driver not found" description="This record does not exist in Firestore." action={<Link className="btn-secondary" to="/admin/salesmen">Back to drivers</Link>} />;

  return (
    <div className="space-y-6">
      <PageHeader title={driver?.name || '…'} subtitle="Driver performance drill-down"
        breadcrumbs={<Link to="/admin/salesmen" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-primary"><ArrowLeft size={14} /> All drivers</Link>}
        actions={<button onClick={toggleActive} className={`btn-${driver?.active === false ? 'primary' : 'danger'}`}>{driver?.active === false ? 'Reactivate' : 'Deactivate'}</button>} />

      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Avatar name={driver?.name} size="xl" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{driver?.name}</h2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1"><Mail size={14} />{driver?.email || '—'}</span>
            <span className="flex items-center gap-1"><Phone size={14} />{driver?.phone || '—'}</span>
            <span className="flex items-center gap-1"><MapPin size={14} />{driver?.vehicle || ''} {driver?.plate || ''}</span>
            <span className="flex items-center gap-1"><Star size={14} className="fill-warning text-warning" />{driver?.rating ?? '—'}</span>
            <StatusBadge status={driver?.status || 'offline'} />
            {driver?.active === false && <Badge color="danger" dot>Inactive</Badge>}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Deliveries done" value={delivered.length} icon={Truck} color="success" />
        <StatCard title="Revenue" value={formatCurrency(revenue)} icon={Truck} color="primary" />
        <StatCard title="Open tasks" value={myTasks.filter((t)=>t.status!=='completed').length} icon={ClipboardList} color="warning" />
        <StatCard title="AI score" value={perf ? `${Math.round(perf.score)}/100` : '—'} icon={Star} color="secondary" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Recent deliveries" subtitle="Assigned work from Firestore" />
          {mine.length === 0 ? <p className="text-sm text-slate-400">No deliveries assigned yet.</p> : (
            <div className="space-y-2">{mine.slice(0,8).map((d)=>(
              <div key={d.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-white/5">
                <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800 dark:text-white">{d.customerName}</p>
                <p className="text-xs text-slate-400">{formatDate(d.scheduledFor)}</p></div>
                <StatusBadge status={d.status} />
              </div>))}</div>
          )}
        </Card>
        <Card><CardHeader title="Tasks" subtitle="From task manager" />
          {myTasks.length === 0 ? <p className="text-sm text-slate-400">No tasks assigned.</p> : (
            <div className="space-y-2">{myTasks.slice(0,8).map((t)=>(
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-white/5">
                <p className="truncate text-sm text-slate-800 dark:text-white">{t.title}</p>
                <Badge color={t.status==='completed'?'success':'primary'}>{t.status.replace('_',' ')}</Badge>
              </div>))}</div>
          )}
        </Card>
      </div>
    </div>
  );
}
