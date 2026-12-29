import { useState } from 'react';
import { motion } from 'framer-motion';
import { PackageCheck, Search, Plus, FileText, CheckCircle2, Clock, Truck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const mockSalesmanOrders = [
  { id: 'ORD-9021', customer: 'Vanguard Electronics', items: '15x Smart Sensors', amount: '₹82,000', date: 'Aug 16, 2026', status: 'Processing' },
  { id: 'ORD-9018', customer: 'Apex Retailers', items: '8x Gateway Hubs', amount: '₹45,000', date: 'Aug 15, 2026', status: 'Shipped' },
  { id: 'ORD-9012', customer: 'Zenith Logistics', items: '20x Asset Trackers', amount: '₹1,20,000', date: 'Aug 14, 2026', status: 'Delivered' },
  { id: 'ORD-9005', customer: 'Horizon Traders', items: '5x GPS Receivers', amount: '₹35,000', date: 'Aug 12, 2026', status: 'Delivered' },
];

export default function SalesmanOrders() {
  const [search, setSearch] = useState('');

  const filtered = mockSalesmanOrders.filter(
    (o) => o.customer.toLowerCase().includes(search.toLowerCase()) || o.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Orders & Deliveries"
        subtitle="Track orders placed for your accounts"
        actions={
          <Button variant="primary" size="sm" className="gap-2">
            <Plus size={16} /> Create New Order
          </Button>
        }
      />

      <Card>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Input
              placeholder="Search by order ID or customer..."
              icon={Search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="p-3.5">Order ID</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Items</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                  <td className="p-3.5 font-semibold text-primary">{order.id}</td>
                  <td className="p-3.5 font-medium text-slate-900 dark:text-white">{order.customer}</td>
                  <td className="p-3.5 text-slate-600 dark:text-slate-300">{order.items}</td>
                  <td className="p-3.5 font-bold text-slate-900 dark:text-white">{order.amount}</td>
                  <td className="p-3.5 text-slate-400 text-xs">{order.date}</td>
                  <td className="p-3.5">
                    <Badge color={order.status === 'Delivered' ? 'success' : order.status === 'Shipped' ? 'primary' : 'warning'}>
                      {order.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
