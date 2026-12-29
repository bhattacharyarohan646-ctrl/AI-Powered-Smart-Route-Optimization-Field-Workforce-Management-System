import { useState } from 'react';
import { User, Mail, Phone } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Avatar from '../../components/ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function SalesmanProfile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile({ name, phone });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" subtitle="Manage your account information" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-6 text-center">
          <Avatar name={user?.name} src={user?.avatar} size="xl" />
          <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            {user?.name}
          </h3>
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400 capitalize">
            {user?.role || 'Salesman'}
          </p>
          <p className="mt-1 text-xs text-slate-400">{user?.email}</p>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Edit Profile Details" />
          <form onSubmit={handleSave} className="space-y-4">
            <Input label="Full Name" icon={User} value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email Address" icon={Mail} value={user?.email || ''} disabled readOnly />
            <Input label="Phone Number" icon={Phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Button type="submit" variant="primary" loading={loading}>
              Save Changes
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}