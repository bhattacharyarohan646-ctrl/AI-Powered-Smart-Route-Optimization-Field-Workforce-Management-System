import { motion } from 'framer-motion';
import { Bell, CheckCheck, Truck, Package, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/formatters';

/**
 * Customer notifications
 */
export default function CustomerNotifications() {
  const { user } = useAuth();
  const { notifications, markAllAsRead } = useNotifications();

  const customerNotifications = notifications.filter(
    (n) => !n.userRole || n.userRole === 'customer'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Delivery updates and alerts"
        actions={
          <Button variant="secondary" icon={CheckCheck} onClick={markAllAsRead}>
            Mark all read
          </Button>
        }
      />

      {customerNotifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
      ) : (
        <div className="space-y-3">
          {customerNotifications.map((n, i) => (
            <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card hover className={`p-4 ${n.read ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Truck className="text-primary" size={20} />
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
          ))}
        </div>
      )}
    </div>
  );
}
