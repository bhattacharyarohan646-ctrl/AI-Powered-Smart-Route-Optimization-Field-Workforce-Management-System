import { useEffect, useMemo, useState } from 'react';
import { Plus, Truck, Gauge, ShieldCheck, Wrench, Fuel, UserCog, Power } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import SearchInput from '../../components/ui/SearchInput';
import EmptyState from '../../components/ui/EmptyState';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { useVehiclesLive } from '../../hooks/liveQueries';
import * as fleet from '../../services/fleetService';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { dataService } from '../../services';
import { formatDate } from '../../utils/formatters';

const TYPES = ['van','sprinter','pickup','box','refrigerated','motorcycle'].map((v)=>({value:v,label:v[0].toUpperCase()+v.slice(1)}));
const FUELS = ['diesel','petrol','electric','hybrid','cng'].map((v)=>({value:v,label:v[0].toUpperCase()+v.slice(1)}));
const loadDrivers = () => (isFirebaseConfigured ? firestoreService.getMany('salesmen').catch(()=>[]) : Promise.resolve(dataService.salesmen()||[]));

export default function Vehicles() {
  const toast = useToast();
  const { data: vehicles, loading } = useVehiclesLive();
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [entry, setEntry] = useState({ kind:'maintenance', date:'', type:'service', litres:'', cost:'', odometer:'', notes:'' });
  useEffect(() => { loadDrivers().then(setDrivers).catch(() => {}); }, []);
  const filtered = useMemo(() => vehicles.filter((v) => `${v.name} ${v.plate} ${v.type}`.toLowerCase().includes(search.toLowerCase())), [vehicles, search]);
  const available = vehicles.filter((v) => !v.currentDriverId && v.status !== 'deleted').length;
  const expiring = vehicles.filter((v) => v.insuranceExpiry && new Date(v.insuranceExpiry) < new Date(Date.now() + 30*864e5)).length;

  const save = async () => {
    if (!form?.name || !form?.plate) { toast.error('Name and plate are required'); return; }
    setBusy(true);
    try {
      if (form.id) await fleet.updateVehicle(form.id, form); else await fleet.createVehicle(form);
      toast.success(form.id ? 'Vehicle updated' : 'Vehicle added'); setForm(null);
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const assign = async (vehicleId, driverId) => {
    try {
      const driver = drivers.find((d) => d.id === driverId);
      await fleet.assignVehicle(vehicleId, driverId, driver?.name || '');
      toast.success('Vehicle assigned');
      setDetail((d) => ({ ...d, currentDriverId: driverId, currentDriverName: driver?.name || '' }));
    } catch (e) { toast.error(e.message); }
  };
  const addEntry = async () => {
    try {
      if (entry.kind === 'maintenance') await fleet.addMaintenanceEntry(detail.id, entry); else await fleet.addFuelEntry(detail.id, entry);
      toast.success(entry.kind === 'maintenance' ? 'Maintenance logged' : 'Fuel logged');
      setEntry({ ...entry, cost:'', litres:'', odometer:'' });
      setDetail(await fleet.getVehicle(detail.id));
    } catch (e) { toast.error(e.message); }
  };
  const deactivate = async (v) => {
    if (!window.confirm(`Deactivate ${v.name} (${v.plate})?`)) return;
    try { await fleet.deactivateVehicle(v.id); toast.success('Vehicle deactivated'); setDetail(null); } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Vehicle Management" subtitle={`${vehicles.length} vehicles in the live fleet`} actions={<Button icon={Plus} onClick={() => setForm({})}>Add Vehicle</Button>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Fleet" value={vehicles.length} icon={Truck} color="primary" />
        <StatCard title="Available" value={available} icon={Gauge} color="success" />
        <StatCard title="Insurance <=30d" value={expiring} icon={ShieldCheck} color={expiring ? 'danger' : 'warning'} />
      </div>
      <SearchInput value={search} onChange={setSearch} placeholder="Search name, plate or type…" className="max-w-md" />
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{[0,1,2].map((i)=><div key={i} className="skeleton h-44 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Truck} title="No vehicles yet" description="Add your first vehicle to start assigning deliveries." action={<Button icon={Plus} onClick={() => setForm({})}>Add Vehicle</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <Card key={v.id} hover className="p-5" onClick={() => setDetail(v)}>
              <div className="flex items-start justify-between">
                <Badge color={v.currentDriverId ? 'primary' : 'success'} dot>{v.currentDriverId ? 'Assigned' : 'Available'}</Badge>
                <Truck className="text-primary" size={20} />
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">{v.name}</h3>
              <p className="text-sm capitalize text-slate-400">{v.type} · {v.plate}</p>
              <div className="mt-4 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                <p className="flex items-center gap-2"><UserCog size={14} />{v.currentDriverName || 'Unassigned'}</p>
                <p className="flex items-center gap-2"><Gauge size={14} />{Number(v.odometer||0).toLocaleString()} km</p>
                <p className="flex items-center gap-2"><ShieldCheck size={14} />Insurance: {v.insuranceExpiry ? formatDate(v.insuranceExpiry) : '—'}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit Vehicle' : 'Add Vehicle'} subtitle="Stored directly in Cloud Firestore">
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[['name','Vehicle name'],['plate','License plate'],['capacityKg','Capacity (kg)'],['odometer','Odometer (km)']].map(([k,label]) => (
                <div key={k}><label className="label">{label}</label><input type={k==='capacityKg'||k==='odometer'?'number':'text'} className="input" value={form[k] ?? ''} onChange={(e)=>setForm({...form,[k]:e.target.value})} /></div>
              ))}
              <div><label className="label">Type</label><select className="input" value={form.type||'van'} onChange={(e)=>setForm({...form,type:e.target.value})}>{TYPES.map((t)=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
              <div><label className="label">Fuel</label><select className="input" value={form.fuelType||'diesel'} onChange={(e)=>setForm({...form,fuelType:e.target.value})}>{FUELS.map((t)=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
              <div><label className="label">Insurance expiry</label><input type="date" className="input" value={form.insuranceExpiry||''} onChange={(e)=>setForm({...form,insuranceExpiry:e.target.value})} /></div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={()=>setForm(null)}>Cancel</Button>
              <Button loading={busy} onClick={save}>{form.id?'Save changes':'Add vehicle'}</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!detail} onClose={()=>setDetail(null)} title={detail?.name||'Vehicle'} subtitle={detail?.plate}>
        {detail && (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div>
              <label className="label">Assigned driver</label>
              <select className="input" value={detail.currentDriverId||''} onChange={(e)=>assign(detail.id,e.target.value)}>
                <option value="">Unassigned</option>
                {drivers.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/5">
              <p className="mb-2 flex items-center gap-2 text-sm font-medium"><Wrench size={15} /> Log maintenance / fuel</p>
              <div className="grid grid-cols-2 gap-2">
                <select className="input" value={entry.kind} onChange={(e)=>setEntry({...entry,kind:e.target.value})}><option value="maintenance">Maintenance</option><option value="fuel">Fuel</option></select>
                <input type="date" className="input" value={entry.date} onChange={(e)=>setEntry({...entry,date:e.target.value})} />
                {entry.kind==='fuel'
                  ? <input type="number" className="input" placeholder="Litres" value={entry.litres} onChange={(e)=>setEntry({...entry,litres:e.target.value})} />
                  : <select className="input" value={entry.type} onChange={(e)=>setEntry({...entry,type:e.target.value})}><option value="service">Service</option><option value="repair">Repair</option><option value="tyres">Tyres</option></select>}
                <input type="number" className="input" placeholder="Cost" value={entry.cost} onChange={(e)=>setEntry({...entry,cost:e.target.value})} />
                {entry.kind==='fuel' && <input type="number" className="input col-span-2" placeholder="Odometer km" value={entry.odometer} onChange={(e)=>setEntry({...entry,odometer:e.target.value})} />}
                <button className="btn-secondary col-span-2" onClick={addEntry}><Fuel size={14} /> Save entry</button>
              </div>
            </div>
            <div><p className="mb-2 text-sm font-medium">Maintenance log</p>
              {(detail.maintenanceLog||[]).length===0 && <p className="text-sm text-slate-400">No entries yet.</p>}
              {(detail.maintenanceLog||[]).slice().reverse().map((m,i)=>(
                <div key={i} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm dark:border-white/5"><span className="capitalize">{m.type} · {formatDate(m.date)}</span><span>₹{Number(m.cost||0).toLocaleString()}</span></div>))}
            </div>
            <div><p className="mb-2 text-sm font-medium">Fuel log</p>
              {(detail.fuelLog||[]).length===0 && <p className="text-sm text-slate-400">No entries yet.</p>}
              {(detail.fuelLog||[]).slice().reverse().map((f,i)=>(
                <div key={i} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm dark:border-white/5"><span>{Number(f.litres||0).toLocaleString()} L · {formatDate(f.date)}</span><span>₹{Number(f.cost||0).toLocaleString()}</span></div>))}
            </div>
            {detail.status !== 'deleted' && <Button variant="danger" icon={Power} onClick={()=>deactivate(detail)}>Deactivate vehicle</Button>}
          </div>
        )}
      </Modal>
    </div>
  );
}
