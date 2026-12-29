import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Mail, Phone, MapPin, Star, Users, Route } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { useSalesmen } from '../../hooks/query';
import { usePagination } from '../../hooks';
import { StatusBadge } from '../../components/ui';

/**
 * Manage salesmen
 */
export default function Salesmen() {
  const navigate = useNavigate();
  const { data: salesmen, isLoading } = useSalesmen();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = useMemo(() => {
    let result = salesmen || [];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.vehicle.toLowerCase().includes(q) ||
          s.plate.toLowerCase().includes(q)
      );
    }
    if (statusFilter) {
      result = result.filter((s) => s.status === statusFilter);
    }
    return result;
  }, [salesmen, search, statusFilter]);

  const pagination = usePagination(filtered, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salesmen"
        subtitle={`Manage your sales team (${filtered.length})`}
        actions={<Button icon={Plus} onClick={() => setShowAdd(true)}>Add Salesman</Button>}
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name, email, or vehicle..."
          className="flex-1"
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'on_trip', label: 'On Trip' },
            { value: 'available', label: 'Available' },
            { value: 'offline', label: 'Offline' },
          ]}
          placeholder="All statuses"
          className="sm:w-48"
        />
      </div>

      {/* Salesmen grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No salesmen found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagination.paginatedItems.map((salesman, i) => (
              <motion.div
                key={salesman.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card hover className="p-5" onClick={() => navigate(`/admin/drivers/${driver.id}`)}>
                  <div className="flex items-start justify-between">
                    <Avatar name={salesman.name} size="lg" status={salesman.status === 'on_trip' ? 'online' : salesman.status === 'available' ? 'busy' : 'offline'} />
                    <StatusBadge status={salesman.status} />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {salesman.name}
                  </h3>
                  <div className="mt-2 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-2"><Mail size={14} /> {salesman.email}</p>
                    <p className="flex items-center gap-2"><Phone size={14} /> {salesman.phone}</p>
                    <p className="flex items-center gap-2"><MapPin size={14} /> {salesman.vehicle} · {salesman.plate}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5">
                    <span className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                      <Star size={14} className="fill-warning text-warning" />
                      {salesman.rating}
                      <span className="text-slate-400">· {salesman.deliveriesCompleted} deliveries</span>
                    </span>
                    {salesman.currentRoute && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Route size={12} /> {salesman.currentRoute}
                      </span>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
            totalItems={filtered.length}
            pageSize={6}
          />
        </>
      )}

      {/* Add salesman modal */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add New Salesman"
        subtitle="Register a new salesman to your team"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {['Full Name', 'Email', 'Phone', 'Vehicle'].map((label) => (
              <div key={label}>
                <label className="label">{label}</label>
                <input className="input" placeholder={`Enter ${label.toLowerCase()}`} />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">License Plate</label>
              <input className="input" placeholder="KA 01 AB 1234" />
            </div>
            <div>
              <label className="label">Base Location</label>
              <input className="input" placeholder="Bengaluru, Karnataka" />
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          <Button onClick={() => { setShowAdd(false); }}>Add Salesman</Button>
        </div>
      </Modal>
    </div>
  );
}