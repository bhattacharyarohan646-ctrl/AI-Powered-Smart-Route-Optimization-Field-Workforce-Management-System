import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Bell, Shield, Palette, Save, Smartphone, Wifi, RefreshCw, Send, Check } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Toggle from '../../components/ui/Toggle';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { useTheme } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import { usePWA } from '../../pwa/usePWA';

/**
 * Admin settings
 */
export default function Settings() {
  const { isDark } = useTheme();
  const toast = useToast();
  const {
    isInstallable,
    isInstalled,
    isOffline,
    pendingSyncCount,
    notificationPermission,
    promptInstall,
    enableNotifications,
    triggerSync,
    testNotification,
  } = usePWA();
  const [syncing, setSyncing] = useState(false);

  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsAlerts: false,
    autoOptimize: true,
    realTimeTracking: true,
    twoFactor: false,
    language: 'en',
    timezone: 'Asia/Kolkata',
    mapProvider: 'google',
  });

  const update = (key, value) => setSettings((s) => ({ ...s, [key]: value }));

  const handleSave = () => {
    toast.success('Settings saved successfully');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your account and platform preferences"
        actions={<Button icon={Save} onClick={handleSave}>Save Changes</Button>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Notifications */}
          <Card>
            <CardHeader title="Notifications" subtitle="Choose what updates you receive" action={<Bell className="text-primary" size={18} />} />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Email notifications</p>
                  <p className="text-sm text-slate-400">Receive daily summaries via email</p>
                </div>
                <Toggle checked={settings.emailNotifications} onChange={(v) => update('emailNotifications', v)} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Push notifications</p>
                  <p className="text-sm text-slate-400">Real-time alerts in the app</p>
                </div>
                <Toggle checked={settings.pushNotifications} onChange={(v) => update('pushNotifications', v)} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">SMS alerts</p>
                  <p className="text-sm text-slate-400">Critical alerts via SMS</p>
                </div>
                <Toggle checked={settings.smsAlerts} onChange={(v) => update('smsAlerts', v)} />
              </div>
            </div>
          </Card>

          {/* Operations */}
          <Card>
            <CardHeader title="Operations" subtitle="Platform behavior" action={<SettingsIcon className="text-primary" size={18} />} />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Auto route optimization</p>
                  <p className="text-sm text-slate-400">Automatically optimize routes (coming soon)</p>
                </div>
                <Toggle checked={settings.autoOptimize} onChange={(v) => update('autoOptimize', v)} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Real-time GPS tracking</p>
                  <p className="text-sm text-slate-400">Broadcast live driver locations</p>
                </div>
                <Toggle checked={settings.realTimeTracking} onChange={(v) => update('realTimeTracking', v)} />
              </div>
            </div>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader title="Security" subtitle="Account protection" action={<Shield className="text-primary" size={18} />} />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Two-factor authentication</p>
                  <p className="text-sm text-slate-400">Extra layer of security for your account</p>
                </div>
                <Toggle checked={settings.twoFactor} onChange={(v) => update('twoFactor', v)} />
              </div>
            </div>
          </Card>
        </div>

        {/* Preferences */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Preferences" subtitle="Localization and appearance" action={<Palette className="text-primary" size={18} />} />
            <div className="space-y-4">
              <div>
                <label className="label">Theme</label>
                <div className="flex gap-3">
                  <Badge color={!isDark ? 'primary' : 'default'}>Light</Badge>
                  <Badge color={isDark ? 'primary' : 'default'}>Dark</Badge>
                </div>
              </div>
              <div>
                <label className="label">Language</label>
                <Select
                  value={settings.language}
                  onChange={(e) => update('language', e.target.value)}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'es', label: 'Spanish' },
                    { value: 'hi', label: 'Hindi' },
                  ]}
                />
              </div>
              <div>
                <label className="label">Timezone</label>
                <Select
                  value={settings.timezone}
                  onChange={(e) => update('timezone', e.target.value)}
                  options={[
                    { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
                    { value: 'Asia/Dubai', label: 'Gulf Standard Time' },
                    { value: 'Asia/Singapore', label: 'Singapore Time' },
                  ]}
                />
              </div>
              <div>
                <label className="label">Map Provider</label>
                <Select
                  value={settings.mapProvider}
                  onChange={(e) => update('mapProvider', e.target.value)}
                  options={[
                    { value: 'google', label: 'Google Maps' },
                    { value: 'mapbox', label: 'Mapbox' },
                  ]}
                />
              </div>
              <div>
                <label className="label">Region</label>
                <Select
                  options={[
                    { value: 'in', label: 'India' },
                    { value: 'ae', label: 'United Arab Emirates' },
                    { value: 'sg', label: 'Singapore' },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* Progressive Web App & Offline System */}
          <Card>
            <CardHeader
              title="Progressive Web App (PWA)"
              subtitle="Offline caching, sync & install state"
              action={<Smartphone className="text-primary" size={18} />}
            />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">App Status</p>
                  <p className="text-xs text-slate-400">
                    {isInstalled ? 'Running as Installed Standalone App' : isInstallable ? 'Ready to Install on this device' : 'Web Browser Mode'}
                  </p>
                </div>
                {isInstalled ? (
                  <Badge color="success">Installed</Badge>
                ) : isInstallable ? (
                  <Button size="sm" icon={Smartphone} onClick={promptInstall}>
                    Install App
                  </Button>
                ) : (
                  <Badge color="default">Browser</Badge>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Push Notifications</p>
                  <p className="text-xs text-slate-400">
                    Permission: <span className="font-semibold">{notificationPermission}</span>
                  </p>
                </div>
                {notificationPermission !== 'granted' ? (
                  <Button size="sm" variant="secondary" onClick={enableNotifications}>
                    Enable
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Send}
                    onClick={async () => {
                      await testNotification('dispatch');
                      toast.success('Test push alert dispatched!');
                    }}
                  >
                    Test Alert
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">Background Sync Queue</p>
                  <p className="text-xs text-slate-400">
                    {pendingSyncCount > 0 ? `${pendingSyncCount} offline actions pending` : 'All offline actions in sync'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={RefreshCw}
                  disabled={syncing || isOffline || pendingSyncCount === 0}
                  onClick={async () => {
                    setSyncing(true);
                    const res = await triggerSync();
                    setSyncing(false);
                    toast.success(`Synced ${res.processed} offline action(s)`);
                  }}
                >
                  {syncing ? 'Syncing...' : 'Sync'}
                </Button>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs text-slate-600 dark:border-white/5 dark:bg-white/5 dark:text-slate-300">
                <p className="font-medium flex items-center gap-1.5 text-primary dark:text-blue-400">
                  <Check size={14} /> Offline Features Enabled
                </p>
                <p className="mt-1">
                  Service Worker caches static assets, fonts, and up to 150 map tiles for offline route viewing and navigation.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
