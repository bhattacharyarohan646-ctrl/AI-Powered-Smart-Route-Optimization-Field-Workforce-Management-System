import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Mail, Phone, MapPin, Star, Users } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { useDrivers, queryKeys } from '../../hooks/query';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { isMockMode } from '../../constants/app';
import { setDocument } from '../../firebase/firestore';
import { usePagination, useDriverLocations } from '../../hooks';
import { StatusBadge } from '../../components/ui';
import { useWarehouse } from '../../hooks/query';
import LiveMap from '../../components/maps/LiveMap';
import PendingRoleRequests from '../../components/admin/PendingRoleRequests';

/**
 * Manage drivers
 */
export default function Drivers() {
  const { data: drivers, isLoading } = useDrivers();
  const { driversWithLocation } = useDriverLocations();
  const { data: warehouse } = useWarehouse();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [newDriver, setNewDriver] = useState({
    name: '',
    email: '',
    phone: '',
    vehicle: '',
    plate: '',
    baseLocation: '',
  });

  const addDriverMutation = useMutation({
    mutationFn: async (driverData) => {
      const driverId = `drv_${Date.now()}`;
      if (isMockMode) {
        return;
      }
      await setDocument('drivers', driverId, {
        uid: driverId,
        ...driverData,
        role: 'driver',
        status: 'available',
      });
    },
    onSuccess: () => {
      toast.success('Driver registered successfully!');
      queryClient.invalidateQueries({ queryKey: queryKeys.salesmen });
      setShowAdd(false);
      setNewDriver({ name: '', email: '', phone: '', vehicle: '', plate: '', baseLocation: '' });
    },
    onError: (err) => {
      toast.error(`Failed to register driver: ${err.message}`);
    },
  });

  const filtered = useMemo(() => {
    let result = drivers || [];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.email.toLowerCase().includes(q) ||
          d.plate.toLowerCase().includes(q)
      );
    }
    if (statusFilter) {
      result = result.filter((d) => d.status === statusFilter);
    }
    return result;
  }, [drivers, search, statusFilter]);

  const pagination = usePagination(filtered, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Drivers"
        subtitle={`Manage your field workforce (${filtered.length})`}
        actions={<Button icon={Plus} onClick={() => setShowAdd(true)}>Add Driver</Button>}
      />
      <PendingRoleRequests
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name, email, or plate..."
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

{/* Live fleet map */}
      <Card>
        <CardHeader
          title="Live Fleet Location"
          subtitle={`${driversWithLocation.length} drivers broadcasting live`}
          action={<Badge color="success" dot>Live</Badge>}
        />
        <LiveMap
          center={{ lat: 30.2502, lng: -97.7502 }}
          height={360}
          drivers={driversWithLocation.map((d) => ({
            id: d.id,
            lat: d.lat,
            lng: d.lng,
            name: d.name,
            status: d.status || 'online',
          }))}
          points={[
            ...(warehouse?.location
              ? [{ id: 'wh', lat: warehouse.location.lat, lng: warehouse.location.lng, label: 'Warehouse', type: 'warehouse' }]
              : []),
            ...(drivers || [])
              .filter((d) => d.location && d.status !== 'offline')
              .map((d) => ({
                id: d.id,
                lat: d.location.lat,
                lng: d.location.lng,
                label: d.name,
                type: 'customer',
              })),
          ]}
        />
      </Card>

      {/* Driver grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No drivers found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagination.paginatedItems.map((driver, i) => (
              <motion.div
                key={driver.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card hover className="p-5">
                  <div className="flex items-start justify-between">
                    <Avatar name={driver.name} size="lg" status={driver.status === 'online' || driver.status === 'on_trip' ? 'online' : driver.status === 'available' ? 'busy' : 'offline'} />
                    <StatusBadge status={driver.status} />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {driver.name}
                  </h3>
                  <div className="mt-2 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-2"><Mail size={14} /> {driver.email}</p>
                    <p className="flex items-center gap-2"><Phone size={14} /> {driver.phone}</p>
                    <p className="flex items-center gap-2"><MapPin size={14} /> {driver.vehicle} · {driver.plate}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5">
                    <span className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                      <Star size={14} className="fill-warning text-warning" />
                      {driver.rating}
                      <span className="text-slate-400">· {driver.deliveriesCompleted} deliveries</span>
                    </span>
                    <Button variant="ghost" size="sm">Details</Button>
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

      {/* Add driver modal */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add New Driver"
        subtitle="Register a new driver to your fleet"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                placeholder="Driver full name"
                value={newDriver.name}
                onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                placeholder="driver@routemind.ai"
                type="email"
                value={newDriver.email}
                onChange={(e) => setNewDriver({ ...newDriver, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                placeholder="+91 98765 43210"
                value={newDriver.phone}
                onChange={(e) => setNewDriver({ ...newDriver, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Vehicle</label>
              <input
                className="input"
                placeholder="Ford Transit Van"
                value={newDriver.vehicle}
                onChange={(e) => setNewDriver({ ...newDriver, vehicle: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">License Plate</label>
              <input
                className="input"
                placeholder="TX-4821"
                value={newDriver.plate}
                onChange={(e) => setNewDriver({ ...newDriver, plate: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Base Location</label>
              <input
                className="input"
                placeholder="Austin Hub"
                value={newDriver.baseLocation}
                onChange={(e) => setNewDriver({ ...newDriver, baseLocation: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          <Button
            loading={addDriverMutation.isPending}
            onClick={() => {
              if (!newDriver.name || !newDriver.email) {
                toast.error('Driver name and email are required');
                return;
              }
              addDriverMutation.mutate(newDriver);
            }}
          >
            Add Driver
          </Button>
        </div>
      </Modal>
    </div>
  );
}
