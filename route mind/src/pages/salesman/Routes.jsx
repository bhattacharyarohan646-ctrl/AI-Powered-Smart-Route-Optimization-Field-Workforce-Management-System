import { motion } from 'framer-motion';
import { Route, MapPin, Navigation, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

const mockRoutes = [
  { id: 'RT-SALES-101', name: 'Gurugram Commercial Belt', stops: 5, distance: '28 km', estTime: '3.5 hrs', status: 'In Progress' },
  { id: 'RT-SALES-102', name: 'South Delhi Retail Hub', stops: 4, distance: '34 km', estTime: '4.0 hrs', status: 'Scheduled' },
  { id: 'RT-SALES-103', name: 'Noida Industrial Area', stops: 6, distance: '45 km', estTime: '5.2 hrs', status: 'Completed' },
];

export default function SalesmanRoutes() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Routes & Field Visits"
        subtitle="Optimized daily routes for client meetings"
        actions={
          <Button variant="primary" size="sm" className="gap-2">
            <Route size={16} /> Optimize Today's Route
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {mockRoutes.map((rt) => (
          <Card key={rt.id} className="relative overflow-hidden">
            <CardHeader
              title={rt.name}
              subtitle={rt.id}
              action={<Badge color={rt.status === 'Completed' ? 'success' : rt.status === 'In Progress' ? 'primary' : 'warning'}>{rt.status}</Badge>}
            />
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Stops:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{rt.stops} Clients</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Distance:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{rt.distance}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Estimated Duration:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{rt.estTime}</span>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/5">
              <Button fullWidth variant="secondary" size="sm" className="gap-2">
                <Navigation size={14} /> Start Navigation
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
