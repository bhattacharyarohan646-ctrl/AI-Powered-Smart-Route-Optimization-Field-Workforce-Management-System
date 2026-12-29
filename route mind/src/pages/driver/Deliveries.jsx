import { motion } from 'framer-motion';
import { Package, MapPin, CheckCircle2, Clock } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useDriverTasks } from '../../hooks/query';
import { useToast } from '../../context/ToastContext';
import { completeDeliveryTask } from '../../services/deliveryService';

/**
 * Driver delivery status management
 */
export default function Deliveries() {
  const { data: tasks, isLoading, refetch } = useDriverTasks();
  const toast = useToast();

  const handleComplete = async (id) => {
    try {
      await completeDeliveryTask(id);
      await refetch();
      toast.success('Delivery marked as completed and customer notified!');
    } catch (err) {
      toast.error('Failed to update delivery status.');
    }
  };


  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Status"
        subtitle="Manage and update your deliveries"
        actions={<Badge color="success" dot>All on track</Badge>}
      />

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}</div>
      ) : (
        <div className="space-y-3">
          {tasks?.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card hover className="p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <Package className="text-primary" size={20} />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{t.customer}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-400"><MapPin size={12} /> {t.address}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Clock size={12} /> {t.time}</span>
                        <span>{t.items?.join(', ')}</span>
                        {t.amount > 0 && <span>${t.amount}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge color={t.status === 'completed' ? 'success' : t.status === 'in_progress' ? 'primary' : 'default'} dot>
                      {t.status.replace('_', ' ')}
                    </Badge>
                    {t.status !== 'completed' && (
                      <Button size="sm" icon={CheckCircle2} onClick={() => handleComplete(t.id)}>
                        Complete
                      </Button>
                    )}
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
