import { useState } from 'react';
import { Siren, ShieldCheck, MapPin, BellRing, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useEmergenciesLive } from '../../hooks/liveQueries';
import * as emergencySvc from '../../services/emergencyService';
import * as notificationService from '../../firebase/notificationService';
import { timeAgo } from '../../utils/formatters';

const STATUS_COLOR = { active:'danger', acknowledged:'warning', resolved:'success' };

export default function Emergency() {
  const toast = useToast();
  const { user } = useAuth();
  const { data: emergencies, loading } = useEmergenciesLive();
  const [tab, setTab] = useState('active');

  const rows = emergencies.filter((e) => tab === 'all' || e.status === tab);
  const activeCount = emergencies.filter((e) => e.status === 'active').length;

  const ack = async (e) => { try { await emergencySvc.acknowledgeEmergency(e, user?.uid); toast.success('Emergency acknowledged'); } catch (err) { toast.error(err.message); } };
  const resolve = async (e) => { try { await emergencySvc.resolveEmergency(e, user?.uid); toast.success('Marked resolved'); } catch (err) { toast.error(err.message); } };
  const enablePush = async () => {
    const token = await notificationService.requestPushPermission();
    token ? toast.success('Push notifications enabled') : toast.warning('Permission denied or unsupported');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Emergency Center" subtitle="Live SOS feed with GPS tracking"
        actions={<Button variant="secondary" icon={BellRing} onClick={enablePush}>Enable push alerts</Button>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Active" value={activeCount} icon={Siren} color={activeCount ? 'danger' : 'success'} />
        <StatCard title="Acknowledged" value={emergencies.filter((x)=>x.status==='acknowledged').length} icon={ShieldCheck} color="warning" />
        <StatCard title="Resolved" value={emergencies.filter((x)=>x.status==='resolved').length} icon={CheckCircle2} color="success" />
        <StatCard title="Total" value={emergencies.length} icon={Siren} color="primary" />
      </div>
      <div className="flex gap-2">
        {['active','acknowledged','resolved','all'].map((t)=>(
          <button key={t} onClick={()=>setTab(t)} className={`rounded-xl px-4 py-2 text-sm font-medium capitalize ${tab===t?'bg-gradient-primary text-white':'border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-dark-card dark:text-slate-300'}`}>{t}</button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-3">{[0,1].map((i)=><div key={i} className="skeleton h-24 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Siren} title={`No ${tab} emergencies`} description="When a team member raises an SOS it appears here instantly." />
      ) : (
        <div className="space-y-3">
          {rows.map((e) => (
            <Card key={e.id} className={`p-5 ${e.status==='active' ? 'border-danger/40' : ''}`}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color={STATUS_COLOR[e.status] || 'default'} dot>{e.status}</Badge>
                    <span className="font-medium capitalize text-slate-900 dark:text-white">{e.type} · {e.raisedByName}</span>
                    <span className="text-xs text-slate-400">{timeAgo(e.createdAt)}</span>
                  </div>
                  {e.message && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{e.message}</p>}
                  {(e.lat != null) ? (
                    <a className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline" target="_blank" rel="noreferrer"
                      href={`https://www.google.com/maps?q=${e.lat},${e.lng}`}><MapPin size={12} /> Live GPS · {Number(e.lat).toFixed(5)}, {Number(e.lng).toFixed(5)}{e.lastFixAt ? ` · fix ${timeAgo(e.lastFixAt)}` : ''}</a>
                  ) : <p className="mt-1 text-xs text-slate-400">No GPS fix attached</p>}
                </div>
                <div className="flex gap-2">
                  {e.status === 'active' && <Button size="sm" onClick={()=>ack(e)}>Acknowledge</Button>}
                  {e.status !== 'resolved' && <Button size="sm" variant="secondary" onClick={()=>resolve(e)}>Resolve</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
