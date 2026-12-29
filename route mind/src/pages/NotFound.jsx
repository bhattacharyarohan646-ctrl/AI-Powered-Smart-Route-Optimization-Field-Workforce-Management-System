import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_ROUTES } from '../constants/navigation';

/**
 * 404 Not Found page
 */
export default function NotFound() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const goHome = () => {
    navigate(user ? (DEFAULT_ROUTES[user?.role] || '/customer') : '/');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-6 text-center dark:bg-dark">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-primary shadow-glow">
          <Compass size={48} className="text-white" />
        </div>
        <h1 className="font-display text-7xl font-bold text-gradient">404</h1>
        <h2 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Page not found
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate-500 dark:text-slate-400">
          The page you're looking for doesn't exist or has been moved. Let's get
          you back on the right route.
        </p>
        <button onClick={goHome} className="btn-primary mt-8">
          <Home size={18} />
          Go Home
        </button>
      </motion.div>
    </div>
  );
}
