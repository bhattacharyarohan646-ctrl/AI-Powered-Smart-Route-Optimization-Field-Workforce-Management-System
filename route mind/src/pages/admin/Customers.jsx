import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Mail, Phone, MapPin, Package, DollarSign } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import SearchInput from '../../components/ui/SearchInput';
import Pagination from '../../components/ui/Pagination';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { useCustomers, queryKeys } from '../../hooks/query';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { isMockMode } from '../../constants/app';
import { setDocument } from '../../firebase/firestore';
import { usePagination } from '../../hooks';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Manage customers
 */
export default function Customers() {
  const navigate = useNavigate();
  const { data: customers, isLoading } = useCustomers();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
  });

  const addCustomerMutation = useMutation({
    mutationFn: async (customerData) => {
      const customerId = `cust_${Date.now()}`;
      if (isMockMode) {
        return;
      }
      await setDocument('customers', customerId, {
        uid: customerId,
        ...customerData,
        role: 'customer',
        status: 'active',
      });
    },
    onSuccess: () => {
      toast.success('Customer registered successfully!');
      queryClient.invalidateQueries({ queryKey: queryKeys.customers });
      setShowAdd(false);
      setNewCustomer({ name: '', email: '', phone: '', address: '' });
    },
    onError: (err) => {
      toast.error(`Failed to register customer: ${err.message}`);
    },
  });

  const filtered = useMemo(() => {
    let result = customers || [];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
      );
    }
    return result;
  }, [customers, search]);

  const pagination = usePagination(filtered, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle={`Manage your customer base (${filtered.length})`}
        actions={<Button icon={Plus} onClick={() => setShowAdd(true)}>Add Customer</Button>}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by name, email, or address..."
        className="max-w-md"
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No customers found"
          description="Try adjusting your search."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagination.paginatedItems.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card hover className="p-5" onClick={() => navigate(`/admin/customers/${c.id}`)}>
                  <div className="flex items-start justify-between">
                    <Avatar name={c.name} size="lg" />
                    <Badge color={c.status === 'active' ? 'success' : 'default'} dot>
                      {c.status}
                    </Badge>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {c.name}
                  </h3>
                  <div className="mt-2 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-2"><Mail size={14} /> {c.email}</p>
                    <p className="flex items-center gap-2"><Phone size={14} /> {c.phone}</p>
                    <p className="flex items-center gap-2"><MapPin size={14} /> {c.address}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5">
                    <div className="flex gap-4 text-sm">
                      <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <Package size={14} /> {c.orders}
                      </span>
                      <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <DollarSign size={14} /> {formatCurrency(c.totalSpent)}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(c.lastOrder)}</span>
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

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Customer"
        subtitle="Register a new customer"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                placeholder="Customer name"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                placeholder="customer@email.com"
                type="email"
                value={newCustomer.email}
                onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                placeholder="+91 98765 43210"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Address</label>
              <input
                className="input"
                placeholder="Street, locality, city and PIN code"
                value={newCustomer.address}
                onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          <Button
            loading={addCustomerMutation.isPending}
            onClick={() => {
              if (!newCustomer.name || !newCustomer.email) {
                toast.error('Customer name and email are required');
                return;
              }
              addCustomerMutation.mutate(newCustomer);
            }}
          >
            Add Customer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
