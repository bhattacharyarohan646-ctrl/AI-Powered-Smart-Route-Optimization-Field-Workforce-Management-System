import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { registerSchema } from '../../utils/validators';
import { useAuth } from '../../AuthContext';
import { isMockMode } from '../../constants/app';
import { useToast } from '../../context/ToastContext';
import { USER_ROLES } from '../../constants/roles';
import { getErrorMessage } from '../../utils/errorHandler';

/**
 * Registration page
 */
export default function Register() {
  const { register: registerWithEmail } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', role: USER_ROLES.CUSTOMER },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await registerWithEmail(data.name, data.email, data.password, data.role);
      if (data.role && data.role !== USER_ROLES.CUSTOMER) {
        toast.success(`Account created as Customer. Request for ${data.role} role is pending admin approval.`);
      } else {
        toast.success('Account created successfully!');
      }
      // Navigation is now handled automatically by AuthRedirect in App.jsx
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Create account
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Join RouteMind AI today
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <Input
          label="Full name"
          placeholder="Aarav Sharma"
          icon={User}
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            placeholder="you@company.in"
            icon={Mail}
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Phone"
            type="tel"
            placeholder="+91 98765 43210"
            icon={Phone}
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <div>
          <label className="label">I am registering as</label>
          <div className="grid grid-cols-3 gap-3">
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
          </div>
          {errors.role?.message && (
            <p className="mt-1.5 text-xs font-medium text-danger">{errors.role.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Min 8 characters"
              icon={Lock}
              error={errors.password?.message}
              inputClassName="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <Input
            label="Confirm password"
            type="password"
            placeholder="Repeat password"
            icon={Lock}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading}>
          Create Account
        </Button>

        {isMockMode && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-slate-600">Demo credentials:</p>
            <ul className="list-disc list-inside text-sm">
              <li>admin@routemind.ai (admin)</li>
              <li>driver@routemind.ai (driver)</li>
              <li>salesman@routemind.ai (salesman)</li>
              <li>customer@routemind.ai (customer)</li>
            </ul>
          </div>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
