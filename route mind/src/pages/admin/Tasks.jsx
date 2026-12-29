import { useEffect, useMemo, useState } from 'react';
import { Plus, CheckCircle2, XCircle, Repeat, ClipboardList } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { useToast } from '../../context/ToastContext';
import { useTasksLive } from '../../hooks/liveQueries';
import * as fleet from '../../services/fleetService';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { dataService } from '../../services';
import { formatDate } from '../../utils/formatters';

const TABS = ['today','upcoming','pending','completed','recurring'];
const loadDrivers = () => (isFirebaseConfigured ? firestoreService.getMany('salesmen').catch(()=>[]) : Promise.resolve(dataService.salesmen()||[]));
const startOfToday = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };

export default function Tasks() {
  const toast = useToast();
  const { data: tasks, loading } = useTasksLive();
  const [drivers, setDrivers] = useState([]);
  const [tab, setTab] = useState('today');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadDrivers().then(setDrivers).catch(() => {}); }, []);

  const buckets = useMemo(() => {
    const t0 = startOfToday();
    const open = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
    return {
      today: open.filter((t) => new Date(t.dueDate) < new Date(t0.getTime() + 864e5)),
      upcoming: open.filter((t) => new Date(t.dueDate) >= new Date(t0.getTime() + 864e5)),
      pending: open.filter((t) => ['urgent','high'].includes(t.priority)),
      completed: tasks.filter((t) => t.status === 'completed'),
      recurring: tasks.filter((t) => t.recurrence && t.recurrence !== 'none' && t.status !== 'cancelled'),
    };
  }, [tasks]);

  const save = async () => {
    if (!form?.title) { toast.error('Title is required'); return; }
    setBusy(true);
    try {
      await fleet.createTask({ ...form, dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined });
      toast.success('Task created'); setForm(null);
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const complete = async (t) => { try { await fleet.completeTask(t); toast.success(t.recurrence !== 'none' ? 'Completed — next occurrence scheduled' : 'Task completed'); } catch (e) { toast.error(e.message); } };
  const cancel = async (t) => { try { await fleet.cancelTask(t.id); toast.success('Task cancelled'); } catch (e) { toast.error(e.message); } };

  const rows = buckets[tab] || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Task Management" subtitle={`${tasks.length} tasks in the workspace`} actions={<Button icon={Plus} onClick={() => setForm({ priority:'medium', recurrence:'none' })}>New Task</Button>} />
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 text-sm font-medium capitalize transition-all ${tab===t?'bg-gradient-primary text-white shadow-soft':'border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-dark-card dark:text-slate-300'}`}>
            {t} <span className="ml-1 opacity-70">{(buckets[t]||[]).length}</span>
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-3">{[0,1,2].map((i)=><div key={i} className="skeleton h-16 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={`No ${tab} tasks`} description="Create a task to get your team moving." />
      ) : (
        <div className="space-y-3">
          {rows.map((t) => {
            const done = t.status === 'completed';
            return (
              <Card key={t.id} className={`p-4 ${done ? 'opacity-60' : ''}`} hover={!done}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`font-medium ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>{t.title}</h3>
                      {t.recurrence && t.recurrence !== 'none' && <Badge color="secondary"><Repeat size={11} /> {t.recurrence}</Badge>}
                      <Badge color={t.priority==='urgent'||t.priority==='high' ? 'danger' : t.priority==='medium' ? 'primary' : 'default'}>{t.priority}</Badge>
                      {done && <Badge color="success" dot>Done</Badge>}
                    </div>
                    <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{t.description || 'No description'} · {formatDate(t.dueDate)} · {t.driverName || 'Unassigned'}</p>
                  </div>
                  {!done && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => complete(t)}>Complete</Button>
                      <Button size="sm" variant="ghost" icon={XCircle} onClick={() => cancel(t)}>Cancel</Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={()=>setForm(null)} title="Create Task" subtitle="Assigned work stored in Cloud Firestore">
        {form && (
          <div className="space-y-4">
            <div><label className="label">Title</label><input className="input" value={form.title||''} onChange={(e)=>setForm({...form,title:e.target.value})} /></div>
            <div><label className="label">Description</label><textarea className="input" rows={2} value={form.description||''} onChange={(e)=>setForm({...form,description:e.target.value})} /></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className="label">Assign to</label>
                <select className="input" value={form.driverId||''} onChange={(e)=>{const d=drivers.find((x)=>x.id===e.target.value);setForm({...form,driverId:e.target.value||null,driverName:d?.name||''});}}>
                  <option value="">Unassigned</option>{drivers.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}
                </select></div>
              <div><label className="label">Due</label><input type="datetime-local" className="input" value={form.dueDate||''} onChange={(e)=>setForm({...form,dueDate:e.target.value})} /></div>
              <div><label className="label">Priority</label>
                <select className="input" value={form.priority} onChange={(e)=>setForm({...form,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
              <div><label className="label">Repeats</label>
                <select className="input" value={form.recurrence} onChange={(e)=>setForm({...form,recurrence:e.target.value})}><option value="none">Never</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={()=>setForm(null)}>Cancel</Button>
              <Button loading={busy} onClick={save}>Create task</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
