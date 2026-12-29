import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, Phone, CheckCircle2, ShieldCheck } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../AuthContext';
import { useToast } from '../../context/ToastContext';
import { USER_ROLES } from '../../constants/roles';
import { z } from 'zod';

const googleProfileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().min(10, 'Enter a valid phone number'),
  role: z.enum(['customer', 'driver', 'salesman', 'admin'], {
    message: 'Please select a role',
  }),
});

/**
 * Onboarding step for users signing in via Google for the first time.
 */
export default function CompleteGoogleProfile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(googleProfileSchema),
    defaultValues: {
      name: user?.displayName || user?.name || '',
      phone: user?.phoneNumber || '',
      role: user?.role || USER_ROLES.CUSTOMER,
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await updateProfile({
        name: data.name,
        phone: data.phone,
        role: data.role,
        profileCompleted: true,
      });
      toast.success('Profile completed successfully!');
      if (data.role === 'admin') navigate('/admin', { replace: true });
      else if (data.role === 'driver') navigate('/driver', { replace: true });
      else if (data.role === 'salesman') navigate('/salesman', { replace: true });
      else navigate('/customer', { replace: true });
    } catch (err) {
      toast.error(err?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="mx-auto max-w-md"
    >
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck size={28} />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Complete Your Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Finish setting up your account to continue
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Full Name"
          placeholder="Your full name"
          icon={User}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Phone Number"
          type="tel"
          placeholder="+91 98765 43210"
          icon={Phone}
          error={errors.phone?.message}
          {...register('phone')}
        />

        <div>
          <label className="label">Select your role</label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all ${
                selectedRole === USER_ROLES.DRIVER
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-slate-200 hover:border-slate-300 dark:border-white/10'
              }`}
            >
              <input
                type="radio"
                value={USER_ROLES.DRIVER}
                className="hidden"
                {...register('role')}
              />
              <span className="text-2xl">🚚</span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Driver
              </span>
            </label>
            <label
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all ${
                selectedRole === USER_ROLES.CUSTOMER
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-slate-200 hover:border-slate-300 dark:border-white/10'
              }`}
            >
              <input
                type="radio"
                value={USER_ROLES.CUSTOMER}
                className="hidden"
                {...register('role')}
              />
              <span className="text-2xl">📦</span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Customer
              </span>
            </label>
            <label
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all ${
                selectedRole === USER_ROLES.SALESMAN
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-slate-200 hover:border-slate-300 dark:border-white/10'
              }`}
            >
              <input
                type="radio"
                value={USER_ROLES.SALESMAN}
                className="hidden"
                {...register('role')}
              />
              <span className="text-2xl">📈</span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Salesman
              </span>
            </label>
            <label
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all ${
                selectedRole === USER_ROLES.ADMIN
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-slate-200 hover:border-slate-300 dark:border-white/10'
              }`}
            >
              <input
                type="radio"
                value={USER_ROLES.ADMIN}
                className="hidden"
                {...register('role')}
              />
              <span className="text-2xl">🛡️</span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Admin
              </span>
            </label>
          </div>
          {errors.role?.message && (
            <p className="mt-1.5 text-xs font-medium text-danger">{errors.role.message}</p>
          )}
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading} icon={CheckCircle2}>
          Save & Proceed
        </Button>
      </form>
    </motion.div>
  );
}
