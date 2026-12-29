import { motion, AnimatePresence } from 'framer-motion';
import { NavLink, useNavigate } from 'react-router-dom';
import { ChevronLeft, LogOut } from 'lucide-react';
import Logo from '../common/Logo';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { getNavItems, DEFAULT_ROUTES } from '../../constants/navigation';
import { ROLE_LABELS } from '../../constants/roles';

/**
 * Animated sidebar navigation
 */
export default function Sidebar() {
  const { user, logout } = useAuth();
  const { collapsed, mobileOpen, toggleCollapsed, closeMobile } = useSidebar();
  const navigate = useNavigate();

  const nav = getNavItems(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMobile}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/60 bg-white/90 backdrop-blur-xl transition-all duration-300 dark:border-white/5 dark:bg-dark/90 lg:translate-x-0 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        } ${
          mobileOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className={`flex items-center justify-between px-5 py-5 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
          <Logo showText={!collapsed} size="sm" />
          <button
            onClick={toggleCollapsed}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 lg:block dark:hover:bg-white/5"
          >
            <motion.div animate={{ rotate: collapsed ? 180 : 0 }}>
              <ChevronLeft size={18} />
            </motion.div>
          </button>
        </div>

        {/* Nav */}
        <nav className="scrollbar-hide flex-1 overflow-y-auto px-3 pb-4">
          <p className={`mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'lg:hidden' : ''}`}>
            Main
          </p>
          <div className="space-y-1">
            {nav.primary?.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={closeMobile}
                className={({ isActive }) =>
                  `nav-link ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${
                    isActive ? 'active' : ''
                  }`
                }
                title={collapsed ? item.name : undefined}
              >
                <item.icon size={18} className="flex-shrink-0" />
                <span className="truncate transition-opacity duration-300">
                  {collapsed ? '' : item.name}
                </span>
              </NavLink>
            ))}
          </div>

          {nav.secondary?.length > 0 && (
            <>
              <p className={`mb-2 mt-6 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'lg:hidden' : ''}`}>
                General
              </p>
              <div className="space-y-1">
                {nav.secondary.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `nav-link ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${
                        isActive ? 'active' : ''
                      }`
                    }
                    title={collapsed ? item.name : undefined}
                  >
                    <item.icon size={18} className="flex-shrink-0" />
                    <span className="truncate transition-opacity duration-300">
                      {collapsed ? '' : item.name}
                    </span>
                  </NavLink>
                ))}
              </div>
            </>
          )}
        </nav>

        {/* User card */}
        <div className="border-t border-slate-200/60 p-3 dark:border-white/5">
          <div className={`flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5 ${collapsed ? 'lg:justify-center' : ''}`}>
            <Avatar name={user?.name} src={user?.avatar} size="sm" />
            {!collapsed && (
              <div className="flex-1 truncate">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-white">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {user?.role ? ROLE_LABELS[user.role] : ''}
                </p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-danger/10 hover:text-danger"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
