import { useState } from 'react';
import { Plus, Package, User, Truck, Calendar, DollarSign, MapPin, MoreVertical } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Table from '../../components/common/Table.jsx';
import { useTable } from '../../hooks/useTable.js';
import Modal from '../../components/common/Modal.jsx';
import DeliveryForm from './DeliveryForm.jsx';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isFirebaseConfigured } from '../../firebase/config';
import { setDocument } from '../../firebase/firestore';

// Mock data for deliveries
const mockDeliveries = [
  { id: 'DEL-001', customer: 'Apex Retailers', driver: 'Rahul Sharma', status: 'Completed', date: '2026-08-17', amount: '12500', origin: 'Warehouse A, Gurugram', destination: 'MG Road, Sector 14, Gurugram' },
  { id: 'DEL-002', customer: 'Vanguard Electronics', driver: 'Priya Singh', status: 'In Progress', date: '2026-08-17', amount: '25000', origin: 'Warehouse B, Gurugram', destination: 'Cyber City, Phase 2, Gurugram' },
  { id: 'DEL-003', customer: 'Horizon Traders', driver: 'Amit Kumar', status: 'Delayed', date: '2026-08-16', amount: '8000', origin: 'Warehouse A, Gurugram', destination: 'Udyog Vihar, Gurugram' },
  { id: 'DEL-004', customer: 'Matrix Supplies', driver: 'Sneha Gupta', status: 'Pending', date: '2026-08-18', amount: '18200', origin: 'Warehouse C, Gurugram', destination: 'Golf Course Road, Gurugram' },
  { id: 'DEL-005', customer: 'Zenith Logistics', driver: 'Karan Verma', status: 'Completed', date: '2026-08-15', amount: '35000', origin: 'Warehouse B, Gurugram', destination: 'DLF Phase 3, Gurugram' },
];

/**
 * Admin Delivery Management page.
 * Displays a list of deliveries with search, sorting, and actions.
 */
export default function AdminDeliveries() {
  const { user } = useAuth();
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deliveriesData, setDeliveriesData] = useState(mockDeliveries);

  const {
    data: deliveries,
    searchQuery,
    setSearchQuery,
    sortKey,
    sortDirection,
    setSort,
  } = useTable(deliveriesData, {
    searchableKeys: ['id', 'customer', 'driver', 'status', 'destination'],
    initialPageSize: 10,
  });

  const handleCreateDelivery = async (newDeliveryData) => {
    const deliveryId = `DEL-${Date.now()}`;
    const newDelivery = {
      id: deliveryId,
      customerName: newDeliveryData.customer || '',
      customer: newDeliveryData.customer || '',
      driverName: newDeliveryData.driver || '',
      scheduledFor: newDeliveryData.date || new Date().toISOString(),
      amount: Number(newDeliveryData.amount) || 0,
      address: newDeliveryData.destination || '',
      origin: newDeliveryData.origin || '',
      salesmanId: user?.uid || null,
      status: 'pending',
    };

    if (isFirebaseConfigured) {
      try {
        await setDocument('deliveries', deliveryId, newDelivery);
        toast.success('Order & Delivery created successfully in Firestore!');
      } catch (err) {
        toast.error(`Error saving delivery: ${err.message}`);
      }
    } else {
      toast.success('Delivery created successfully!');
    }

    setDeliveriesData((prev) => [newDelivery, ...prev]);
    setIsModalOpen(false);
  };

  const columns = [
    {
      key: 'id',
      header: 'Delivery ID',
      sortable: true,
      render: (row) => (
        <div className="font-semibold text-primary">{row.id}</div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-white">{row.customer}</p>
          <p className="text-xs text-slate-400 flex items-center gap-1"><MapPin size={12} /> {row.destination}</p>
        </div>
      ),
    },
    {
      key: 'driver',
      header: 'Driver',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <User size={14} className="text-slate-400" />
          <span className="text-slate-600 dark:text-slate-300">{row.driver || 'Unassigned'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <Badge
          color={
            row.status === 'Completed' ? 'success' :
            row.status === 'In Progress' ? 'primary' :
            row.status === 'Delayed' ? 'danger' :
            'warning'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Calendar size={14} />
          <span>{new Date(row.date).toLocaleDateString()}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (row) => (
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          ₹{Number(row.amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreVertical size={16} />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Management"
        subtitle="Oversee all ongoing, scheduled, and completed deliveries."
        actions={
          <Button variant="primary" size="sm" className="gap-2" onClick={() => setIsModalOpen(true)}>
            <Plus size={16} /> Create Delivery
          </Button>
        }
      />

      <Card>
        <Table
          data={deliveries}
          columns={columns}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSortChange={setSort}
          emptyMessage="No deliveries found."
        />
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Delivery">
        <DeliveryForm onSubmit={handleCreateDelivery} onCancel={() => setIsModalOpen(false)} />
      </Modal>
    </div>
  );
}