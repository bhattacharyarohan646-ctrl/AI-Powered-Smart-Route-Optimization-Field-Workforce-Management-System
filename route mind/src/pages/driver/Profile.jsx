import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Car, MapPin, Camera, Save, Star } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

/**
 * Driver profile
 */
export default function DriverProfile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    vehicle: user?.vehicle || 'Tata Ace Gold',
    plate: user?.plate || 'KA 01 AB 1234',
    address: 'Indiranagar, Bengaluru, Karnataka 560038',
  });

  const handleChange = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = () => {
    updateProfile({ name: form.name, phone: form.phone });
    toast.success('Profile updated successfully');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        subtitle="Manage your personal information"
        actions={<Button icon={Save} onClick={handleSave}>Save Changes</Button>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile card */}
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <Avatar name={user?.name} size="xl" />
                <button
                  onClick={() => toast.info('Photo upload coming soon')}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-lg"
                >
                  <Camera size={14} />
                </button>
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                {user?.name}
              </h2>
              <p className="text-sm text-slate-400">{user?.email}</p>
              <div className="mt-3 flex items-center gap-2">
                <Badge color="primary" dot>Active Driver</Badge>
                <span className="flex items-center gap-1 text-sm text-slate-500">
                  <Star size={14} className="fill-warning text-warning" /> 4.8
                </span>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center dark:border-white/5">
              <div>
                <p className="font-display text-xl font-bold text-slate-900 dark:text-white">342</p>
                <p className="text-xs text-slate-400">Deliveries</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-slate-900 dark:text-white">96%</p>
                <p className="text-xs text-slate-400">On-time</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-slate-900 dark:text-white">2y</p>
                <p className="text-xs text-slate-400">Experience</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Edit form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader title="Personal Information" subtitle="Update your details" action={<User className="text-primary" size={18} />} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input className="input pl-10" value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input className="input pl-10" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input className="input pl-10" value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input className="input pl-10" value={form.address} onChange={(e) => handleChange('address', e.target.value)} />
                </div>
              </div>
            </div>
          </Card>

          <Card className="mt-6">
            <CardHeader title="Vehicle Information" subtitle="Your assigned vehicle" action={<Car className="text-primary" size={18} />} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Vehicle</label>
                <input className="input" value={form.vehicle} onChange={(e) => handleChange('vehicle', e.target.value)} />
              </div>
              <div>
                <label className="label">License Plate</label>
                <input className="input" value={form.plate} onChange={(e) => handleChange('plate', e.target.value)} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
