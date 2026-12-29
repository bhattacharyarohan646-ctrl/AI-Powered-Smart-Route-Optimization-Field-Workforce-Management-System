import { useEffect, useMemo, useState } from 'react';
import { Plus, Package, Ban, StickyNote } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import FilterPanel from '../../components/ui/FilterPanel';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { useDeliveriesLive } from '../../hooks/liveQueries';
import * as deliverySvc from '../../services/deliveryService';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { dataService } from '../../services';
import { formatDateTime, formatCurrency } from '../../utils/formatters';
import { DELIVERY_STATUS } from '../../constants/firebase';

const loadDrivers = () => (isFirebaseConfigured ? firestoreService.getMany('salesmen').catch(()=>[]) : Promise.resolve(dataService.salesmen()||[]));
const EMPTY_F = { status:'', priority:'', driver:'', fromDate:'', toDate:'' };

export default function Deliveries() {
  const toast = useToast();
  const { data: deliveries, loading } = useDeliveriesLive();
  const [drivers, setDrivers] = useState([]);
  const [filters, setFilters] = useState(EMPTY_F);
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadDrivers().then(setDrivers).catch(() => {}); }, []);

  const filtered = useMemo(() => deliveries.filter((d) => {
    if (filters.status && d.status !== filters.status) return false;
    if (filters.priority && d.priority !== filters.priority) return false;
    if (filters.driver && d.driverId !== filters.driver) return false;
    const t = new Date(d.scheduledFor || d.createdAt || 0);
    if (filters.fromDate && t < new Date(filters.fromDate)) return false;
    if (filters.toDate && t > new Date(filters.toDate + 'T23:59:59')) return false;
    return true;
  }), [deliveries, filters]);

  const c = useMemo(() => ({
    total: deliveries.length,
    active: deliveries.filter((d)=>[DELIVERY_STATUS.ASSIGNED,DELIVERY_STATUS.IN_TRANSIT].includes(d.status)).length,
    delivered: deliveries.filter((d)=>d.status===DELIVERY_STATUS.DELIVERED).length,
    pending: deliveries.filter((d)=>d.status===DELIVERY_STATUS.PENDING).length,
  }), [deliveries]);

  const save = async () => {
    if (!form?.customerName || !form?.address) { toast.error('Customer and address are required'); return; }
    setBusy(true);
    try {
      await deliverySvc.createDelivery({ ...form, scheduledFor: form.scheduledFor ? new Date(form.scheduledFor).toISOString() : undefined });
      toast.success('Delivery created'); setForm(null);
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const act = async (fn, msg) => { setBusy(true); try { await fn(); toast.success(msg); setDetail(null); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };

  const detailNext = detail ? deliverySvc.nextDeliveryStatus(detail.status) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Deliveries" subtitle={`${c.total} deliveries · live from Firestore`}
        actions={(
          <div className="flex flex-wrap items-center gap-3">
            <FilterPanel filters={filters} onChange={(k,v)=>setFilters((f)=>({...f,[k]:v}))} onReset={()=>setFilters(EMPTY_F)} options={{ drivers: drivers.map((d)=>({value:d.id,label:d.name})) }} activeCount={Object.values(filters).filter(Boolean).length} label="Delivery Filters" />
            <Button icon={Plus} onClick={()=>setForm({ priority:'medium' })}>New Delivery</Button>
          </div>
        )} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Total" value={c.total} icon={Package} color="primary" />
        <StatCard title="In transit" value={c.active} color="warning" icon={Package} />
        <StatCard title="Delivered" value={c.delivered} color="success" icon={Package} />
        <StatCard title="Pending" value={c.pending} color="secondary" icon={Package} />
      </div>
      {loading ? (
        <div className="space-y-3">{[0,1,2].map((i)=><div key={i} className="skeleton h-20 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Package} title="No deliveries match" description="Adjust filters or create a delivery." />
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => (
            <Card key={d.id} hover className="cursor-pointer p-4" onClick={() => { setDetail(d); setNote(''); }}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-slate-900 dark:text-white">{d.customerName}</h3>
                    <StatusBadge status={d.status} />
                    <Badge color={d.priority==='urgent'||d.priority==='high'?'danger':'primary'}>{d.priority}</Badge>
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{d.address}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(d.scheduledFor)} · {d.driverName || 'Unassigned'} · {formatCurrency(d.amount)}</p>
                </div>
                <span className="text-xs text-slate-400">View lifecycle →</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={()=>setForm(null)} title="New Delivery" subtitle="Created in Cloud Firestore with a full audit timeline">
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className="label">Customer name</label><input className="input" value={form.customerName||''} onChange={(e)=>setForm({...form,customerName:e.target.value})} /></div>
              <div><label className="label">Customer phone</label><input className="input" value={form.customerPhone||''} onChange={(e)=>setForm({...form,customerPhone:e.target.value})} /></div>
              <div className="sm:col-span-2"><label className="label">Delivery address</label><input className="input" value={form.address||''} onChange={(e)=>setForm({...form,address:e.target.value})} /></div>
              <div><label className="label">Items</label><input className="input" value={form.items||''} onChange={(e)=>setForm({...form,items:e.target.value})} /></div>
              <div><label className="label">Amount</label><input type="number" className="input" value={form.amount??''} onChange={(e)=>setForm({...form,amount:e.target.value})} /></div>
              <div><label className="label">Priority</label>
                <select className="input" value={form.priority} onChange={(e)=>setForm({...form,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
              <div><label className="label">Scheduled for</label><input type="datetime-local" className="input" value={form.scheduledFor||''} onChange={(e)=>setForm({...form,scheduledFor:e.target.value})} /></div>
              <div className="sm:col-span-2"><label className="label">Assign driver now (optional)</label>
                <select className="input" value={form.driverId||''} onChange={(e)=>{const d=drivers.find((x)=>x.id===e.target.value);setForm({...form,driverId:e.target.value||null,driverName:d?.name||''});}}>
                  <option value="">Leave pending</option>{drivers.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}
                </select></div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={()=>setForm(null)}>Cancel</Button>
              <Button loading={busy} onClick={save}>Create delivery</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!detail} onClose={()=>setDetail(null)} title={`Delivery · ${detail?.customerName||''}`} subtitle={detail ? `${detail.status.replace('_',' ')} · ${formatCurrency(detail.amount)}` : ''}>
        {detail && (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className="label">Assign driver</label>
                <select className="input" value={detail.driverId||''} disabled={busy}
                  onChange={(e)=>{const d=drivers.find((x)=>x.id===e.target.value); act(()=>deliverySvc.assignDriver(detail,d.id,d.name),'Driver assigned');}}>
                  <option value="">Select driver…</option>{drivers.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}
                </select></div>
              <div className="flex items-end gap-2">
                {detailNext && <Button loading={busy} onClick={()=>act(()=>deliverySvc.transitionDelivery(detail,detailNext),`Marked ${detailNext.replace('_',' ')}`)}>Mark {detailNext.replace('_',' ')}</Button>}
                {![DELIVERY_STATUS.DELIVERED,DELIVERY_STATUS.CANCELLED].includes(detail.status) &&
                  <Button variant="danger" icon={Ban} onClick={()=>act(()=>deliverySvc.cancelDelivery(detail,'Cancelled from console'),'Delivery cancelled')}>Cancel</Button>}
              </div>
            </div>

            {(detail.podPhotoUrl || detail.podSignatureUrl) && (
              <div className="rounded-xl bg-success/10 p-4">
                <p className="mb-2 text-sm font-medium text-success">Proof of delivery</p>
                <div className="flex gap-3">
                  {detail.podPhotoUrl && <a href={detail.podPhotoUrl} target="_blank" rel="noreferrer"><img src={detail.podPhotoUrl} alt="POD" className="h-24 w-24 rounded-lg object-cover" /></a>}
                  {detail.podSignatureUrl && <img src={detail.podSignatureUrl} alt="Signature" className="h-24 w-32 rounded-lg border border-slate-200 bg-white object-contain dark:border-white/10" />}
                </div>
                {detail.podNotes && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{detail.podNotes}</p>}
                {detail.podLocation && <p className="text-xs text-slate-400">GPS: {Number(detail.podLocation.lat).toFixed(5)}, {Number(detail.podLocation.lng).toFixed(5)}</p>}
              </div>
            )}

            <div>
              <p className="mb-2 text-sm font-medium">Timeline</p>
              <div className="space-y-2">
                {(detail.timeline||[]).slice().reverse().map((t,i)=>(
                  <div key={i} className="flex items-start gap-3 rounded-lg border border-slate-100 p-2.5 dark:border-white/5">
                    <span className="mt-0.5 h-2 w-2 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p className="text-sm capitalize font-medium text-slate-800 dark:text-white">{t.status.replace(/_/g,' ')}</p>
                      {t.note && <p className="text-xs text-slate-500 dark:text-slate-400">{t.note}</p>}
                      <p className="text-[11px] text-slate-400">{formatDateTime(t.at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium"><StickyNote size={14} /> Notes</p>
              <div className="mb-2 space-y-1">
                {(detail.notes||[]).slice().reverse().map((n,i)=><p key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-white/5">{n.text}</p>)}
              </div>
              <div className="flex gap-2">
                <input className="input flex-1" placeholder="Add an internal note…" value={note} onChange={(e)=>setNote(e.target.value)} />
                <Button variant="secondary" loading={busy} onClick={async()=>{ if(!note.trim())return; await deliverySvc.addDeliveryNote(detail,note); const fresh=await deliverySvc.getDelivery(detail.id); setDetail(fresh); setNote(''); toast.success('Note added'); }}>Add</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
