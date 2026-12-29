import { Bell } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';

const mockSalesmanNotifications = [
  { id: 'n1', title: 'Order Delivered', message: 'Order ORD-9012 for Zenith Logistics has been delivered successfully.', time: '10 min ago', type: 'success' },
  { id: 'n2', title: 'New Customer Assigned', message: 'Apex Retailers has been assigned to your sales territory.', time: '1 hour ago', type: 'info' },
  { id: 'n3', title: 'Target Milestone', message: 'Congratulations! You reached 75% of your monthly sales target.', time: '1 day ago', type: 'warning' },
];

export default function SalesmanNotifications() {
  return (
    <div className="space-y-6">
      <PageHeader title="Sales Notifications" subtitle="Updates on client orders, deliveries & target achievements" />

      <Card className="divide-y divide-slate-100 dark:divide-white/5">
        {mockSalesmanNotifications.map((n) => (
          <div key={n.id} className="flex items-start gap-4 p-4">
            <div className={`mt-1 flex h-9 w-9 items-center justify-center rounded-xl font-bold ${
              n.type === 'success' ? 'bg-success/10 text-success' : n.type === 'warning' ? 'bg-amber-500/10 text-amber-600' : 'bg-primary/10 text-primary'
            }`}>
              <Bell size={18} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</h4>
                <span className="text-xs text-slate-400">{n.time}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}