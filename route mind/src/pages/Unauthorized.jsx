import React from 'react';
import { ShieldAlert, ArrowLeft, Home, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { useAuth } from '../AuthContext';

/**
 * 403 Forbidden / Unauthorized page
 */
export default function Unauthorized() {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  const handleGoHome = () => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'driver') navigate('/driver');
    else if (role === 'salesman') navigate('/salesman');
    else if (role === 'customer') navigate('/customer');
    else navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-6 text-center dark:bg-dark">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-danger/10 text-danger shadow-soft">
        <ShieldAlert size={40} />
      </div>

      <span className="rounded-full bg-danger/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-danger">
        403 Access Denied
      </span>

      <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white">
        Unauthorized Access
      </h1>

      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        You do not have permission to view this resource. Your current role is{' '}
        <span className="font-semibold text-slate-800 dark:text-white uppercase">
          {role || 'Guest'}
        </span>
        .
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Go Back
        </Button>
        <Button icon={Home} onClick={handleGoHome}>
          Go to Dashboard
        </Button>
        <Button variant="ghost" icon={LogIn} onClick={logout}>
          Switch Account
        </Button>
      </div>
    </div>
  );
}
