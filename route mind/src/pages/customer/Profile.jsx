import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, Camera, Save } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

/**
 * Customer profile
 */
export default function CustomerProfile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || 'Indiranagar, Bengaluru, Karnataka 560038',
  });

  const handleChange = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = () => {
    updateProfile({ ...form });
    toast.success('Profile updated successfully');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal information"
        actions={<Button icon={Save} onClick={handleSave}>Save Changes</Button>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile card */}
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
            <div className="mt-3">
              <Badge color="primary" dot>Customer</Badge>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center dark:border-white/5">
            <div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-white">47</p>
              <p className="text-xs text-slate-400">Orders</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-white">44</p>
              <p className="text-xs text-slate-400">Delivered</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-white">2</p>
              <p className="text-xs text-slate-400">Active</p>
            </div>
          </div>
        </Card>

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
        </div>
      </div>
    </div>
  );
}
