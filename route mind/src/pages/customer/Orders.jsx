import { motion } from 'framer-motion';
import { Package, MapPin, Calendar, Truck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { useCustomerOrders } from '../../hooks/query';
import { formatDate, formatCurrency, formatDateTime } from '../../utils/formatters';

/**
 * Customer order history
 */
export default function CustomerOrders() {
  const { data: orders } = useCustomerOrders();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order History"
        subtitle="View all your past and current orders"
        actions={<Badge color="primary"><Package size={14} /> {orders?.length || 0} Orders</Badge>}
      />

      <div className="space-y-4">
        {orders?.map((o, i) => (
          <motion.div key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card hover className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-primary/10">
                    <Package className="text-primary" size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white">{o.id}</h3>
                      <Badge color={o.status === 'delivered' ? 'success' : o.status === 'out_for_delivery' ? 'primary' : 'default'} dot>
                        {o.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{o.items}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Calendar size={12} /> Placed {formatDate(o.placedOn)}</span>
                      <span className="flex items-center gap-1"><MapPin size={12} /> {o.address}</span>
                      <span className="flex items-center gap-1"><Truck size={12} /> {o.carrier}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {formatCurrency(o.total)}
                  </p>
                  <p className="text-xs text-slate-400">Total</p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
