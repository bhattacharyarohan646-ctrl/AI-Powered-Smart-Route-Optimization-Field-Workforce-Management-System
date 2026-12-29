import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useClickOutside } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import { ROLE_LABELS } from '../../constants/roles';
import { DEFAULT_ROUTES } from '../../constants/navigation';

/**
 * User profile dropdown menu
 */
export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const ref = useClickOutside(() => setOpen(false));

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const profileLink = user?.role ? `${DEFAULT_ROUTES[user.role]}/profile` : '/profile';

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
      >
        <Avatar name={user?.name} src={user?.avatar} size="sm" />
        <div className="hidden text-left md:block">
          <p className="text-sm font-medium text-slate-800 dark:text-white">{user?.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user?.role ? ROLE_LABELS[user.role] : ''}
          </p>
        </div>
        <ChevronDown size={16} className="hidden text-slate-400 md:block" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-card"
          >
            <div className="border-b border-slate-100 px-4 py-3 dark:border-white/5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
            <div className="p-2">
              <button
                onClick={() => navigate(profileLink)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <User size={16} />
                Profile
              </button>
              <button
                onClick={() => navigate(`${DEFAULT_ROUTES[user?.role]}/settings`)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <Settings size={16} />
                Settings
              </button>
            </div>
            <div className="border-t border-slate-100 p-2 dark:border-white/5">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/5"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
