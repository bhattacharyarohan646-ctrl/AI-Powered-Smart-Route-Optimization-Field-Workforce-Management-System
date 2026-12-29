import { Menu, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../common/ThemeToggle';
import NotificationBell from '../common/NotificationBell';
import UserMenu from '../common/UserMenu';
import SearchInput from '../ui/SearchInput';
import useOnline from '../../hooks/useOnline';
import { usePWA } from '../../pwa/usePWA';

/**
 * Top navigation bar for authenticated layouts
 */
export default function Navbar({ onMenuClick, title }) {
  const navigate = useNavigate();
  const isOnline = useOnline();
  const { isInstallable, isInstalled, promptInstall } = usePWA();

  return (
    <header className="glass-nav sticky top-0 z-30 flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"
        >
          <Menu size={18} />
        </button>
        <h2 className="hidden font-display text-lg font-semibold text-slate-800 dark:text-white sm:block">
          {title}
        </h2>
      </div>

      <div className="flex flex-1 justify-center px-4">
        <SearchInput
          className="hidden max-w-md flex-1 md:block"
          placeholder="Search routes, drivers, orders..."
          onChange={(v) => {
            if (v.trim()) navigate(`/admin/search?q=${encodeURIComponent(v.trim())}`);
          }}
        />
      </div>

      <div className="flex items-center gap-2">
        {/* Install button if eligible */}
        {isInstallable && !isInstalled && (
          <button
            onClick={promptInstall}
            className="flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all hover:bg-primary/20 active:scale-95 dark:text-blue-400"
            title="Install RouteMind as App"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        {!isOnline && (
          <span className="rounded-lg bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
            Offline
          </span>
        )}
        <ThemeToggle />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
