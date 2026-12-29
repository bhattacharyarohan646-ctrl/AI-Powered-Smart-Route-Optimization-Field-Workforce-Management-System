import { motion } from 'framer-motion';
import { History, Route, MapPin, Clock, Star, DollarSign } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { useDriverHistory } from '../../hooks/query';
import { formatDate, formatDistance, formatDuration, formatCurrency } from '../../utils/formatters';

/**
 * Driver delivery history
 */
export default function DriverHistory() {
  const { data: history, isLoading } = useDriverHistory();

  return (
    <div className="space-y-6">
      <PageHeader
        title="History"
        subtitle="Your past routes and deliveries"
        actions={<Badge color="primary"><History size={14} /> Full History</Badge>}
      />

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24 w-full" />)}</div>
      ) : (
        <div className="space-y-4">
          {history?.map((h, i) => (
            <motion.div key={h.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card hover className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-primary/10">
                      <Route className="text-primary" size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">{h.route}</h3>
                        <Badge color="success">{h.completed}/{h.stops} completed</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatDate(h.date)}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="text-center">
                      <MapPin className="mx-auto mb-1 text-primary" size={16} />
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDistance(h.distance)}</p>
                      <p className="text-xs text-slate-400">Distance</p>
                    </div>
                    <div className="text-center">
                      <Clock className="mx-auto mb-1 text-primary" size={16} />
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDuration(h.duration)}</p>
                      <p className="text-xs text-slate-400">Duration</p>
                    </div>
                    <div className="text-center">
                      <Star className="mx-auto mb-1 fill-warning text-warning" size={16} />
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{h.rating}</p>
                      <p className="text-xs text-slate-400">Rating</p>
                    </div>
                    <div className="text-center">
                      <DollarSign className="mx-auto mb-1 text-success" size={16} />
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{formatCurrency(h.earned)}</p>
                      <p className="text-xs text-slate-400">Earned</p>
                    </div>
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
