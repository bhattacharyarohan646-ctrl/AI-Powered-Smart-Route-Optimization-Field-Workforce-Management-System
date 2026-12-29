import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Route,
  Navigation,
  Package,
  Bell,
  Sparkles,
  Users,
  ShoppingCart,
  MessageSquare,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useNotifications } from '../../context/NotificationContext';

export default function MobileBottomNav() {
  const { user } = useAuth();
  const location = useLocation();
  const { unreadCount } = useNotifications();

  const role = user?.role || 'driver';

  const getTabs = () => {
    switch (role) {
      case 'admin':
        return [
          { name: 'Home', path: '/admin/dashboard', icon: LayoutDashboard },
          { name: 'Routes', path: '/admin/routes', icon: Route },
          { name: 'Deliveries', path: '/admin/deliveries', icon: Package },
          { name: 'AI Insights', path: '/admin/ai-insights', icon: Sparkles },
          { name: 'Alerts', path: '/admin/notifications', icon: Bell, badge: unreadCount },
        ];
      case 'driver':
        return [
          { name: 'Home', path: '/driver/dashboard', icon: LayoutDashboard },
          { name: 'Routes', path: '/driver/routes', icon: Route },
          { name: 'GPS', path: '/driver/live-gps', icon: Navigation },
          { name: 'Tasks', path: '/driver/deliveries', icon: Package },
          { name: 'Alerts', path: '/driver/notifications', icon: Bell, badge: unreadCount },
        ];
      case 'salesman':
        return [
          { name: 'Home', path: '/salesman/dashboard', icon: LayoutDashboard },
          { name: 'Clients', path: '/salesman/customers', icon: Users },
          { name: 'Orders', path: '/salesman/orders', icon: ShoppingCart },
          { name: 'Routes', path: '/salesman/routes', icon: Route },
          { name: 'Alerts', path: '/salesman/notifications', icon: Bell, badge: unreadCount },
        ];
      case 'customer':
        return [
          { name: 'Home', path: '/customer/dashboard', icon: LayoutDashboard },
          { name: 'Orders', path: '/customer/orders', icon: ShoppingCart },
          { name: 'Live ETA', path: '/customer/eta', icon: Navigation },
          { name: 'Chat', path: '/customer/chat', icon: MessageSquare },
          { name: 'Support', path: '/customer/support', icon: HelpCircle },
        ];
      default:
        return [
          { name: 'Home', path: '/driver/dashboard', icon: LayoutDashboard },
          { name: 'Routes', path: '/driver/routes', icon: Route },
          { name: 'Alerts', path: '/driver/notifications', icon: Bell },
        ];
    }
  };

  const tabs = getTabs();

  const handleTabClick = () => {
    // Native Android micro-vibration feedback
    if (typeof window !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(10);
      } catch (e) {
        // Ignore if unsupported
      }
    }
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 block lg:hidden border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-dark-card/95 transition-all shadow-lg"
      aria-label="Mobile Navigation"
    >
      <div className="flex h-16 items-center justify-around px-2">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path;
          const IconComponent = tab.icon;

          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              onClick={handleTabClick}
              className="group relative flex flex-1 flex-col items-center justify-center py-1 select-none"
            >
              {/* Active pill background */}
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute -top-1 h-1 w-8 rounded-full bg-primary"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}

              <div
                className={`relative flex h-8 w-12 items-center justify-center rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <IconComponent size={20} className="transition-transform group-active:scale-90" />

                {/* Badge if present */}
                {Boolean(tab.badge) && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white shadow-sm ring-1 ring-white dark:ring-dark">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`mt-0.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'font-semibold text-primary dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.name}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
