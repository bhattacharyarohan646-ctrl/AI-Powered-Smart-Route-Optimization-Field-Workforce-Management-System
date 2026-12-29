import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, UserRound, Phone, Mail, MapPin, Package } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Table from './Table.jsx';
import { useTable } from './useTable.js';

// Mock data for customers
const mockCustomers = [
  { id: 'CUST-001', name: 'Apex Retailers', contact: 'John Doe', phone: '+91 98765 43210', email: 'john.doe@apex.com', address: 'MG Road, Sector 14, Gurugram', status: 'Active', deliveries: 50 },
  { id: 'CUST-002', name: 'Vanguard Electronics', contact: 'Jane Smith', phone: '+91 99887 76655', email: 'jane.smith@vanguard.com', address: 'Cyber City, Phase 2, Gurugram', status: 'Active', deliveries: 45 },
  { id: 'CUST-003', name: 'Horizon Traders', contact: 'Peter Jones', phone: '+91 88776 65544', email: 'peter.jones@horizon.com', address: 'Udyog Vihar, Gurugram', status: 'Inactive', deliveries: 20 },
  { id: 'CUST-004', name: 'Matrix Supplies', contact: 'Alice Brown', phone: '+91 77665 54433', email: 'alice.brown@matrix.com', address: 'Golf Course Road, Gurugram', status: 'Active', deliveries: 60 },
  { id: 'CUST-005', name: 'Zenith Logistics', contact: 'Bob White', phone: '+91 66554 43322', email: 'bob.white@zenith.com', address: 'DLF Phase 3, Gurugram', status: 'Active', deliveries: 35 },
  { id: 'CUST-006', name: 'Global Imports', contact: 'Charlie Green', phone: '+91 91234 56789', email: 'charlie.g@global.com', address: 'Sector 29, Gurugram', status: 'Active', deliveries: 70 },
];

/**
 * Admin Customer Management page.
 * Displays a list of customers with search, sorting, and actions.
 */
export default function AdminCustomers() {
  const {
    data: customers,
    searchQuery,
    setSearchQuery,
    sortKey,
    sortDirection,
    setSort,
    // currentPage,
    // setCurrentPage,
    // pageSize,
    // setPageSize,
    // totalPages,
    // totalItems,
  } = useTable(mockCustomers, {
    searchableKeys: ['name', 'contact', 'email', 'address'],
    initialPageSize: 10,
  });

  const columns = [
    {
      key: 'name',
      header: 'Customer Name',
      sortable: true,
      render: (row) => (
        <div className="font-medium text-slate-900 dark:text-white">{row.name}</div>
      ),
    },
    {
      key: 'contactInfo',
      header: 'Contact Info',
      render: (row) => (
        <div>
          <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1"><UserRound size={14} /> {row.contact}</p>
          <p className="text-xs text-slate-400 flex items-center gap-1"><Mail size={12} /> {row.email}</p>
          <p className="text-xs text-slate-400 flex items-center gap-1"><Phone size={12} /> {row.phone}</p>
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      render: (row) => (
        <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1"><MapPin size={14} /> {row.address}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <Badge color={row.status === 'Active' ? 'success' : 'secondary'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'deliveries',
      header: 'Deliveries',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
          <Package size={14} /> {row.deliveries}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="ghost" size="sm">View Profile</Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Management"
        subtitle="Manage your client accounts and their delivery history."
        actions={
          <Button variant="primary" size="sm" className="gap-2">
            <Plus size={16} /> Add New Customer
          </Button>
        }
      />

      <Card>
        <Table
          data={customers}
          columns={columns}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSortChange={setSort}
          emptyMessage="No customers found."
        />
        {/* Pagination controls would go here */}
      </Card>
    </div>
  );
}