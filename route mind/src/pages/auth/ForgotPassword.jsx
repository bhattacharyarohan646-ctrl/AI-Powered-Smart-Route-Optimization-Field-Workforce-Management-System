import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { forgotPasswordSchema } from '../../utils/validators';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

/**
 * Forgot password page
 */
export default function ForgotPassword() {
  const toast = useToast();
  const { resetPassword } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success('Reset link sent to your email');
    } catch {
      toast.error('Failed to send reset link');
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
      <Link
        to="/login"
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-primary dark:text-slate-400"
      >
        <ArrowLeft size={16} />
        Back to login
      </Link>

      {sent ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
            <CheckCircle2 className="text-success" size={32} />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Check your email
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            We've sent a password reset link to your email address. Follow the
            instructions to reset your password.
          </p>
          <Link to="/login" className="btn-primary mt-8">
            Return to Login
          </Link>
        </motion.div>
      ) : (
        <>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Reset password
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Enter your email and we'll send you a reset link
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
            <Button type="submit" fullWidth size="lg" loading={loading}>
              Send Reset Link
            </Button>
          </form>
        </>
      )}
    </motion.div>
  );
}
