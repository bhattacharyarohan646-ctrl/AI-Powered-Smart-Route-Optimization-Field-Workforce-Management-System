import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Trash2,
  Edit2,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Search,
  Building,
  Navigation,
  RefreshCw,
  Plus,
  Compass,
} from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Select from '../ui/Select';
import Input from '../ui/Input';
import ProgressBar from '../ui/ProgressBar';
import { OPTIMIZATION_MODES } from '../../constants/optimization';
import { batchGeocodeLocations } from '../../services/excel/batchGeocoding';
import { geocode } from '../../services/maps/geocoding';

/**
 * Preview table for uploaded Excel records with configuration for
 * Start Location, Route Type, and AI Optimization.
 */
export default function LocationPreviewTable({
  rows = [],
  warehouse,
  drivers = [],
  onUpdateRows,
  onOptimize,
  isOptimizing = false,
}) {
  const [search, setSearch] = useState('');
  const [startType, setStartType] = useState('warehouse'); // 'warehouse' | 'custom' | 'driver'
  const [customStartAddr, setCustomStartAddr] = useState('');
  const [customStartCoords, setCustomStartCoords] = useState(null);
  const [selectedDriverStartId, setSelectedDriverStartId] = useState('');
  const [returnToDepot, setReturnToDepot] = useState(true);
  const [optMode, setOptMode] = useState(OPTIMIZATION_MODES.BALANCED);

  // Geocoding progress state
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeProgress, setGeocodeProgress] = useState(null);

  // Row editing modal/inline state
  const [editingRowId, setEditingRowId] = useState(null);
  const [editFormData, setEditFormData] = useState({});

  // Filtered rows
  const filteredRows = useMemo(() => {
    if (!search) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.customer?.toLowerCase().includes(q) ||
        r.address?.toLowerCase().includes(q) ||
        r.orderId?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const missingCoordsCount = useMemo(() => {
    return rows.filter((r) => !r.lat || !r.lng || !r.location).length;
  }, [rows]);

  const handleStartGeocoding = async () => {
    setIsGeocoding(true);
    try {
      const { geocodedRows } = await batchGeocodeLocations(
        rows,
        (prog) => setGeocodeProgress(prog)
      );
      onUpdateRows?.(geocodedRows);
    } finally {
      setIsGeocoding(false);
      setGeocodeProgress(null);
    }
  };

  const handleDeleteRow = (id) => {
    const next = rows.filter((r) => r.id !== id);
    onUpdateRows?.(next);
  };

  const handleStartEdit = (row) => {
    setEditingRowId(row.id);
    setEditFormData({ ...row });
  };

  const handleSaveEdit = () => {
    const next = rows.map((r) => (r.id === editingRowId ? { ...editFormData, status: 'ready' } : r));
    onUpdateRows?.(next);
    setEditingRowId(null);
  };

  const handleCustomAddrBlur = async () => {
    if (!customStartAddr.trim()) return;
    const coords = await geocode(customStartAddr);
    if (coords) {
      setCustomStartCoords(coords);
    }
  };

  const handleTriggerOptimize = async () => {
    // Resolve start location
    let startLoc = warehouse || { name: 'Central Depot', location: { lat: 28.4595, lng: 77.0266 } };

    if (startType === 'custom') {
      let coords = customStartCoords;
      if (!coords && customStartAddr) {
        coords = await geocode(customStartAddr);
      }
      if (coords) {
        startLoc = {
          name: customStartAddr || 'Custom Start Point',
          location: coords,
        };
      }
    } else if (startType === 'driver') {
      const targetDrv = drivers.find((d) => d.id === selectedDriverStartId) || drivers[0];
      if (targetDrv?.location) {
        startLoc = {
          name: `${targetDrv.name} (Current GPS)`,
          location: targetDrv.location,
        };
      }
    }

    onOptimize?.({
      stops: rows,
      warehouse: startLoc,
      mode: optMode,
      returnToDepot,
    });
  };

  return (
    <div className="space-y-6">
      {/* Route Configuration Panel */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-white/5 sm:grid-cols-3">
        {/* 1. Start Location */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Building size={14} className="text-primary" /> Start Location
          </label>
          <Select
            value={startType}
            onChange={(e) => setStartType(e.target.value)}
            options={[
              { value: 'warehouse', label: `Warehouse: ${warehouse?.name || 'Main Hub'}` },
              { value: 'custom', label: 'Custom Address' },
              { value: 'driver', label: 'Driver Live GPS Location' },
            ]}
          />
          {startType === 'custom' && (
            <div className="mt-2">
              <Input
                placeholder="Enter starting address..."
                value={customStartAddr}
                onChange={(e) => setCustomStartAddr(e.target.value)}
                onBlur={handleCustomAddrBlur}
              />
            </div>
          )}
          {startType === 'driver' && (
            <div className="mt-2">
              <Select
                value={selectedDriverStartId}
                onChange={(e) => setSelectedDriverStartId(e.target.value)}
                options={(drivers || []).map((d) => ({ value: d.id, label: `${d.name} (${d.plate || 'Active'})` }))}
                placeholder="Select Driver..."
              />
            </div>
          )}
        </div>

        {/* 2. End Location / Return to Depot */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Compass size={14} className="text-primary" /> Route Type
          </label>
          <div className="space-y-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="radio"
                name="returnOption"
                checked={returnToDepot}
                onChange={() => setReturnToDepot(true)}
                className="text-primary focus:ring-primary"
              />
              <span>Return to Depot (Closed Tour)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="radio"
                name="returnOption"
                checked={!returnToDepot}
                onChange={() => setReturnToDepot(false)}
                className="text-primary focus:ring-primary"
              />
              <span>Finish at Last Delivery (Open Tour)</span>
            </label>
          </div>
        </div>

        {/* 3. Optimization Mode */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Zap size={14} className="text-primary" /> Optimization Mode
          </label>
          <Select
            value={optMode}
            onChange={(e) => setOptMode(e.target.value)}
            options={[
              { value: OPTIMIZATION_MODES.BALANCED, label: '⚡ Balanced (Time + Distance)' },
              { value: OPTIMIZATION_MODES.SHORTEST, label: '📏 Shortest Distance' },
              { value: OPTIMIZATION_MODES.FASTEST, label: '⏱️ Fastest (Minimal Travel Time)' },
              { value: OPTIMIZATION_MODES.FUEL_EFFICIENT, label: '🌱 Fuel Efficient' },
            ]}
          />
        </div>
      </div>

      {/* Geocoding Notice & Action */}
      {missingCoordsCount > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-amber-500/10 p-4 text-amber-700 dark:text-amber-400 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle size={18} className="flex-shrink-0" />
            <span>
              <strong>{missingCoordsCount}</strong> address(es) require geocoding before route optimization.
            </span>
          </div>
          <Button
            size="sm"
            onClick={handleStartGeocoding}
            disabled={isGeocoding}
            icon={isGeocoding ? RefreshCw : MapPin}
          >
            {isGeocoding ? 'Geocoding Addresses…' : 'Batch Geocode with Google Maps'}
          </Button>
        </div>
      )}

      {/* Geocoding Progress Bar */}
      {isGeocoding && geocodeProgress && (
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
          <div className="flex justify-between text-xs font-medium">
            <span>Resolving coordinates ({geocodeProgress.current} / {geocodeProgress.total})</span>
            <span>{geocodeProgress.percentage}%</span>
          </div>
          <ProgressBar value={geocodeProgress.percentage} color="primary" />
        </div>
      )}

      {/* Search & Actions Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer, address, or order ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-primary focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            <strong>{rows.length}</strong> stops ready
          </span>
          <Button
            size="md"
            onClick={handleTriggerOptimize}
            disabled={isOptimizing || isGeocoding || rows.length === 0}
            icon={isOptimizing ? RefreshCw : Zap}
          >
            {isOptimizing ? 'Running RouteMind TSP…' : 'Optimize Route (AI)'}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-white/10 dark:bg-slate-900">
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Delivery Address</th>
                <th className="px-4 py-3">Coordinates</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filteredRows.map((row, i) => {
                const hasCoords = row.lat && row.lng;
                const isEditing = editingRowId === row.id;

                if (isEditing) {
                  return (
                    <tr key={row.id} className="bg-primary/5">
                      <td className="px-4 py-2 font-bold text-slate-400">{i + 1}</td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={editFormData.customer || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })}
                          className="w-full rounded border border-slate-300 p-1 text-xs dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={editFormData.address || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                          className="w-full rounded border border-slate-300 p-1 text-xs dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-1">
                          <input
                            type="number"
                            placeholder="Lat"
                            value={editFormData.lat || ''}
                            onChange={(e) => setEditFormData({ ...editFormData, lat: parseFloat(e.target.value) })}
                            className="w-16 rounded border border-slate-300 p-1 text-[11px] dark:bg-slate-800"
                          />
                          <input
                            type="number"
                            placeholder="Lng"
                            value={editFormData.lng || ''}
                            onChange={(e) => setEditFormData({ ...editFormData, lng: parseFloat(e.target.value) })}
                            className="w-16 rounded border border-slate-300 p-1 text-[11px] dark:bg-slate-800"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={editFormData.priority || 'normal'}
                          onChange={(e) => setEditFormData({ ...editFormData, priority: e.target.value })}
                          className="rounded border border-slate-300 p-1 text-xs dark:bg-slate-800"
                        >
                          <option value="urgent">Urgent</option>
                          <option value="high">High</option>
                          <option value="normal">Normal</option>
                          <option value="low">Low</option>
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={editFormData.orderId || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, orderId: e.target.value })}
                          className="w-24 rounded border border-slate-300 p-1 text-xs dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="xs" onClick={handleSaveEdit}>Save</Button>
                          <Button size="xs" variant="ghost" onClick={() => setEditingRowId(null)}>Cancel</Button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-semibold text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">
                      {row.customer}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.address}
                    </td>
                    <td className="px-4 py-3">
                      {hasCoords ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-success">
                          <CheckCircle2 size={12} /> {row.lat.toFixed(4)}, {row.lng.toFixed(4)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-500">
                          <AlertTriangle size={12} /> Needs Geocoding
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        color={
                          row.priority === 'urgent'
                            ? 'danger'
                            : row.priority === 'high'
                            ? 'warning'
                            : 'default'
                        }
                        size="sm"
                      >
                        {row.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {row.orderId || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(row)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-primary dark:hover:bg-white/10"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-danger dark:hover:bg-white/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
