import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Package, Flame } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import { useDeliveriesLive } from '../../hooks/liveQueries';
import { useToast } from '../../context/ToastContext';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { dataService } from '../../services';
import { formatCurrency, formatDate, timeAgo } from '../../utils/formatters';

export default function CustomerDetail() {
  const { customerId } = useParams();
  const toast = useToast();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const { data: deliveries } = useDeliveriesLive([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (isFirebaseConfigured) setCustomer(await firestoreService.getById('customers', customerId));
        if (!isFirebaseConfigured) setCustomer((dataService.customers()||[]).find((c)=>c.id===customerId) || null);
      } finally { setLoading(false); }
    })();
  }, [customerId]);

  const mine = deliveries.filter((d) => d.customerId === customerId || (d.customerName && d.customerName === customer?.name));
  const spent = mine.filter((d)=>d.status==='delivered').reduce((s,d)=>s+Number(d.amount||0),0);
  const current = mine.find((d)=>['assigned','in_transit','arrived'].includes(d.status));

  const toggleActive = async () => {
    try {
      const newActive = !(customer?.active ?? true);
      if (isFirebaseConfigured) {
        await firestoreService.update('users', customerId, { active: newActive }).catch(() => {});
        await firestoreService.update('customers', customerId, { active: newActive }).catch(() => {});
      }
      toast.success(newActive ? 'Customer reactivated' : 'Customer deactivated');
      setCustomer({ ...customer, active: newActive });
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (!loading && !customer) return <EmptyState icon={Package} title="Customer not found" action={<Link className="btn-secondary" to="/admin/customers">Back to customers</Link>} />;

  return (
    <div className="space-y-6">
      <PageHeader title={customer?.name || '…'} subtitle="Customer profile & delivery history"
        breadcrumbs={<Link to="/admin/customers" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-primary"><ArrowLeft size={14} /> All customers</Link>}
        actions={<button onClick={toggleActive} className={`btn-${customer?.active === false ? 'primary' : 'danger'}`}>{customer?.active === false ? 'Reactivate' : 'Deactivate'}</button>} />

      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Avatar name={customer?.name} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{customer?.name}</h2>
            {customer?.priority && <Badge color={customer.priority==='vip'?'secondary':'primary'}><Flame size={11} /> {customer.priority}</Badge>}
            <Badge color={customer?.status==='active'?'success':'default'} dot>{customer?.status}</Badge>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1"><Mail size={14} />{customer?.email || '—'}</span>
            <span className="flex items-center gap-1"><Phone size={14} />{customer?.phone || '—'}</span>
            <span className="flex items-center gap-1"><MapPin size={14} />{customer?.address || '—'}</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Total orders" value={mine.length} icon={Package} color="primary" />
        <StatCard title="Delivered" value={mine.filter((d)=>d.status==='delivered').length} icon={Package} color="success" />
        <StatCard title="Lifetime spend" value={formatCurrency(spent)} icon={Package} color="secondary" />
        <StatCard title="Last order" value={mine[0] ? timeAgo(mine[0].scheduledFor) : '—'} icon={Package} color="warning" />
      </div>

      {current && (
        <Card className="p-5"><CardHeader title="Current delivery" subtitle={`${current.driverName || 'Unassigned'} · ${formatDate(current.scheduledFor)}`} action={<StatusBadge status={current.status} />} />
          <p className="text-sm text-slate-500 dark:text-slate-400">{current.address}</p>
        </Card>
      )}

      <Card><CardHeader title="Delivery history" subtitle="From Firestore deliveries" />
        {mine.length === 0 ? <p className="text-sm text-slate-400">No deliveries recorded yet.</p> : (
          <div className="space-y-2">{mine.map((d)=>(
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 dark:border-white/5">
              <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800 dark:text-white">{d.items || 'Delivery'} · {formatCurrency(d.amount)}</p>
              <p className="text-xs text-slate-400">{formatDate(d.scheduledFor)} · {d.driverName || 'Unassigned'}</p></div>
              <StatusBadge status={d.status} />
            </div>))}</div>
        )}
      </Card>
    </div>
  );
}
