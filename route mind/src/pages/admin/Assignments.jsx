import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Plus, Truck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Avatar from '../../components/ui/Avatar';
import SearchInput from '../../components/ui/SearchInput';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import { useAssignments } from '../../hooks/query';
import { useDrivers } from '../../hooks/query';
import { formatDate } from '../../utils/formatters';

/**
 * Route assignments management
 */
export default function Assignments() {
  const { data: assignments, isLoading } = useAssignments();
  const { data: availableDrivers } = useDrivers();
  const [search, setSearch] = useState('');
  const [showAssign, setShowAssign] = useState(false);

  const filtered = useMemo(() => {
    if (!search) return assignments || [];
    const q = search.toLowerCase();
    return (assignments || []).filter(
      (a) =>
        a.route.toLowerCase().includes(q) ||
        a.driver?.name?.toLowerCase().includes(q)
    );
  }, [assignments, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        subtitle="Assign routes to drivers"
        actions={<Button icon={Plus} onClick={() => setShowAssign(true)}>New Assignment</Button>}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search by route or driver..." className="max-w-md" />

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No assignments" description="Create a new assignment to get started." />
      ) : (
        <div className="space-y-3">
          {filtered.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card hover className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-secondary/10">
                      <ClipboardList className="text-secondary" size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">Route {a.route}</h3>
                        <StatusBadge status={a.status} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {a.stops} stops · {formatDate(a.date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {a.driver ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={a.driver.name} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{a.driver.name}</p>
                          <p className="text-xs text-slate-400">{a.vehicle}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-sm italic text-slate-400"><Truck size={14} /> Unassigned</span>
                    )}
                    <Button variant="ghost" size="sm">Details</Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={showAssign}
        onClose={() => setShowAssign(false)}
        title="New Assignment"
        subtitle="Assign a route to a driver"
      >
        <div className="space-y-4">
          <div>
            <label className="label">Driver</label>
            <Select
              options={(availableDrivers || []).map((d) => ({ value: d.id, label: d.name }))}
              placeholder="Select a driver"
            />
          </div>
          <div>
            <label className="label">Route</label>
            <Select
              options={[
                { value: 'RT-2024-095', label: 'West Lake - Standard' },
                { value: 'RT-2024-096', label: 'Airport Corridor' },
              ]}
              placeholder="Select a route"
            />
          </div>
          <div>
            <label className="label">Vehicle</label>
            <input className="input" placeholder="Vehicle details" />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowAssign(false)}>Cancel</Button>
          <Button onClick={() => setShowAssign(false)}>Assign Route</Button>
        </div>
      </Modal>
    </div>
  );
}
