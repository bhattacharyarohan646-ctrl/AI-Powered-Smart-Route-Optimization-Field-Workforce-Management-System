import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { loginSchema } from '../../utils/validators';
import { useAuth } from '../../AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/errorHandler';
import { isMockMode } from '../../constants/app';

/**
 * Login page
 */
export default function Login() {
  const { login, googleLogin } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      toast.success('Welcome back!');
      // Navigation is now handled automatically by AuthRedirect in App.jsx
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const onGoogleSignIn = async () => {
    if (!googleLogin) return; // Guard if auth isn't ready
    setLoading(true);
    try {
      await googleLogin();
      // Navigation is now handled automatically by AuthRedirect in App.jsx
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setLoading(false); }
  };

  const handleDemoLogin = (email, password) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Welcome back
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Sign in to your RouteMind AI account
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <Input
          label="Email address"
          type="email"
          placeholder="you@company.in"
          icon={Mail}
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            icon={Lock}
            error={errors.password?.message}
            inputClassName="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-[38px] text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember"
              {...register('remember')}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <label htmlFor="remember" className="text-sm text-slate-600 dark:text-slate-300">
              Remember me
            </label>
          </div>
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading}>
          Sign In
        </Button>
        {import.meta.env.VITE_APP_MODE === 'live' && (
          <Button type="button" variant="secondary" fullWidth onClick={onGoogleSignIn} disabled={loading}>
            Continue with Google
          </Button>
        )}
      </form>

      {/* Demo credentials (mock mode only) */}
      {isMockMode && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Demo Quick Sign-In (Click to select)
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleDemoLogin('admin@routemind.ai', 'Admin@123')}
              className="flex flex-col rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/10 dark:bg-white/5"
            >
              <span className="font-semibold text-primary">🛡️ Administrator</span>
              <span className="text-slate-400">admin@routemind.ai</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('driver@routemind.ai', 'Driver@123')}
              className="flex flex-col rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/10 dark:bg-white/5"
            >
              <span className="font-semibold text-primary">🚚 Driver / Field Agent</span>
              <span className="text-slate-400">driver@routemind.ai</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('salesman@routemind.ai', 'Salesman@123')}
              className="flex flex-col rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/10 dark:bg-white/5"
            >
              <span className="font-semibold text-primary">📈 Salesman</span>
              <span className="text-slate-400">salesman@routemind.ai</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('customer@routemind.ai', 'Customer@123')}
              className="flex flex-col rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/10 dark:bg-white/5"
            >
              <span className="font-semibold text-primary">📦 Customer</span>
              <span className="text-slate-400">customer@routemind.ai</span>
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Don't have an account?{' '}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Create one
        </Link>
      </p>
    </motion.div>
  );
}
