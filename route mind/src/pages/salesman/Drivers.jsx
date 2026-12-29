import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, UserRoundCheck, UserRoundX, Car, Star } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Table from './Table.jsx';
import { useTable } from './useTable.js';

// Mock data for drivers
const mockDrivers = [
  { id: 'DRV-001', name: 'Rahul Sharma', email: 'rahul.s@routemind.com', phone: '+91 98765 11111', status: 'Active', rating: 4.8, vehicle: 'MH12AB1234', deliveries: 120, hours: 250 },
  { id: 'DRV-002', name: 'Priya Singh', email: 'priya.s@routemind.com', phone: '+91 98765 22222', status: 'Active', rating: 4.5, vehicle: 'MH12CD5678', deliveries: 110, hours: 230 },
  { id: 'DRV-003', name: 'Amit Kumar', email: 'amit.k@routemind.com', phone: '+91 98765 33333', status: 'Inactive', rating: 4.2, vehicle: 'MH12EF9012', deliveries: 90, hours: 180 },
  { id: 'DRV-004', name: 'Sneha Gupta', email: 'sneha.g@routemind.com', phone: '+91 98765 44444', status: 'Active', rating: 4.9, vehicle: 'MH12GH3456', deliveries: 150, hours: 300 },
  { id: 'DRV-005', name: 'Karan Verma', email: 'karan.v@routemind.com', phone: '+91 98765 55555', status: 'Active', rating: 4.7, vehicle: 'MH12IJ7890', deliveries: 130, hours: 270 },
  { id: 'DRV-006', name: 'Deepika Rao', email: 'deepika.r@routemind.com', phone: '+91 98765 66666', status: 'Inactive', rating: 4.0, vehicle: 'MH12KL1234', deliveries: 80, hours: 160 },
  { id: 'DRV-007', name: 'Arjun Reddy', email: 'arjun.r@routemind.com', phone: '+91 98765 77777', status: 'Active', rating: 4.6, vehicle: 'MH12MN5678', deliveries: 100, hours: 210 },
];

/**
 * Admin Drivers Management page.
 * Displays a list of drivers with search, sorting, and actions.
 */
export default function AdminDrivers() {
  const {
    data: drivers,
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
  } = useTable(mockDrivers, {
    searchableKeys: ['name', 'email', 'phone', 'vehicle'],
    initialPageSize: 10,
  });

  const columns = [
    {
      key: 'name',
      header: 'Driver Name',
      sortable: true,
      render: (row) => (
        <div className="font-medium text-slate-900 dark:text-white">{row.name}</div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact Info',
      render: (row) => (
        <div>
          <p className="text-slate-600 dark:text-slate-300">{row.email}</p>
          <p className="text-xs text-slate-400">{row.phone}</p>
        </div>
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
      key: 'rating',
      header: 'Rating',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1 text-amber-500">
          <Star size={14} fill="currentColor" /> {row.rating}
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehicle',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
          <Car size={14} /> {row.vehicle}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="ghost" size="sm">View Details</Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Driver Management"
        subtitle="Manage your fleet of delivery drivers and their performance."
        actions={
          <Button variant="primary" size="sm" className="gap-2">
            <Plus size={16} /> Add New Driver
          </Button>
        }
      />

      <Card>
        <Table
          data={drivers}
          columns={columns}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSortChange={setSort}
          emptyMessage="No drivers found."
        />
        {/* Pagination controls would go here */}
      </Card>
    </div>
  );
}