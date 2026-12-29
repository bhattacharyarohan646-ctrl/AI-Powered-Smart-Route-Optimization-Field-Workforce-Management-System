import { useEffect, useRef, useState } from 'react';
import { Siren, MapPin, Square } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useMyEmergenciesLive } from '../../hooks/liveQueries';
import * as emergencySvc from '../../services/emergencyService';
import { EMERGENCY_TYPES } from '../../services/emergencyService';
import { timeAgo } from '../../utils/formatters';

const STATUS_COLOR = { active:'danger', acknowledged:'warning', resolved:'success' };

export default function SOS() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: mine } = useMyEmergenciesLive(user?.uid);
  const [type, setType] = useState('accident');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(null); // emergency id
  const watchRef = useRef(null);

  const stopSharing = () => {
    if (watchRef.current) { navigator.geolocation.clearWatch(watchRef.current); watchRef.current = null; }
    setSharing(null);
  };
  useEffect(() => () => stopSharing(), []); // eslint-disable-line

  const raise = () => {
    if (!navigator.geolocation) { toast.error('Geolocation unavailable on this device'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        const em = await emergencySvc.raiseEmergency({
          uid: user?.uid, name: user?.name, role: 'salesman', type, message,
          location,
        });
        setSharing(em.id);
        setMessage('');
        toast.success('SOS sent — operations notified with your live location');
      } catch (e) { toast.error(e.message || 'Failed to send SOS'); } finally { setBusy(false); }
    }, (err) => { setBusy(false); toast.error('Location permission denied — SOS not sent'); }, { enableHighAccuracy: true, timeout: 12000 });
  };

  const shareLive = (em) => {
    stopSharing();
    setSharing(em.id);
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => emergencySvc.pushEmergencyFix(em.id, { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }).catch(() => {}),
      () => {}, { enableHighAccuracy: true }
    );
    toast.info('Live GPS sharing started');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Emergency / SOS" subtitle="One tap alerts operations with your live GPS" />

      <Card className="p-6 text-center">
        {!sharing ? (
          <>
            <button onClick={raise} disabled={busy}
              className="mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-danger text-white shadow-[0_0_60px_-10px_rgba(239,68,68,0.7)] transition-transform hover:scale-105 active:scale-95 disabled:opacity-50">
              <div><Siren size={44} /><p className="mt-1 text-sm font-bold tracking-widest">SOS</p></div>
            </button>
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Pressing sends your GPS position to operations immediately.</p>
          </>
        ) : (
          <div className="py-6">
            <Badge color="danger" dot>SOS ACTIVE · LIVE GPS SHARING</Badge>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Operations can see your moving position on the map.</p>
            <Button variant="secondary" icon={Square} onClick={stopSharing}>Stop live sharing</Button>
          </div>
        )}
        <div className="mx-auto mt-6 grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
          <select className="input" value={type} onChange={(e)=>setType(e.target.value)}>
            {EMERGENCY_TYPES.map((t)=><option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input className="input" placeholder="Optional note…" value={message} onChange={(e)=>setMessage(e.target.value)} />
        </div>
      </Card>

      <Card><CardHeader title="My emergencies" subtitle="Synced in real time" />
        {(mine||[]).length === 0 ? <EmptyState icon={Siren} title="No emergencies raised" /> : (
          <div className="space-y-2">{mine.map((e)=>(
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 dark:border-white/5">
              <div>
                <div className="flex items-center gap-2"><span className="capitalize font-medium text-slate-800 dark:text-white">{e.type}</span><Badge color={STATUS_COLOR[e.status]||'default'} dot>{e.status}</Badge></div>
                <p className="text-xs text-slate-400">{timeAgo(e.createdAt)}{e.lat!=null && <> · <MapPin size={10} className="inline" /> {Number(e.lat).toFixed(4)}, {Number(e.lng).toFixed(4)}</>}</p>
              </div>
              {e.status !== 'resolved' && e.id !== sharing && (
                <button className="btn-secondary !px-3 !py-1.5 !text-xs" onClick={()=>shareLive(e)}>Share live GPS</button>
              )}
            </div>))}</div>
        )}
      </Card>
    </div>
  );
}
