import { motion } from 'framer-motion';
import { Bell, CheckCheck, AlertTriangle, CheckCircle2, ClipboardList, CalendarCheck, Truck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/formatters';

const typeConfig = {
  assignment: { icon: ClipboardList, color: 'text-primary bg-primary/10' },
  alert: { icon: AlertTriangle, color: 'text-danger bg-danger/10' },
  success: { icon: CheckCircle2, color: 'text-success bg-success/10' },
  attendance: { icon: CalendarCheck, color: 'text-secondary bg-secondary/10' },
  delivery: { icon: Truck, color: 'text-warning bg-warning/10' },
};

/**
 * Notifications page
 */
export default function Notifications() {
  const { user } = useAuth();
  const { notifications, markAllAsRead, loadNotifications } = useNotifications();

  // Load on mount
  if (typeof notifications === 'undefined') {
    loadNotifications(user?.role, user?.uid);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on all activity"
        actions={
          <Button variant="secondary" icon={CheckCheck} onClick={markAllAsRead}>
            Mark all read
          </Button>
        }
      />

      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
      ) : (
        <div className="space-y-3">
          {notifications.map((n, i) => {
            const config = typeConfig[n.type] || typeConfig.alert;
            return (
              <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card hover className={`p-4 ${n.read ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${config.color}`}>
                      <config.icon size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-slate-900 dark:text-white">{n.title}</h3>
                        <span className="text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{n.message}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
