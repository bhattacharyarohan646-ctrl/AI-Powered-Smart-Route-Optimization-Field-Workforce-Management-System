import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Route as RouteIcon,
  Plus,
  MapPin,
  Zap,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Layers,
  ArrowRight,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import ProgressBar from '../../components/ui/ProgressBar';
import Avatar from '../../components/ui/Avatar';
import EmptyState from '../../components/ui/EmptyState';
import { useRoutes, useOptimizationStops, useWarehouse, useDrivers } from '../../hooks/query';
import { useToast } from '../../context/ToastContext';
import { formatDuration, formatDistance } from '../../utils/formatters';
import { optimizeRoute } from '../../services/optimization';
import { updateDocument } from '../../firebase/firestore';
import ExcelUploader from '../../components/routes/ExcelUploader';
import LocationPreviewTable from '../../components/routes/LocationPreviewTable';
import RouteOptimizationVisualizer from '../../components/routes/RouteOptimizationVisualizer';

/**
 * Enterprise Admin Routes Management & Excel Optimization Suite.
 */
export default function Routes() {
  const toast = useToast();
  const { data: routes, isLoading, refetch: refetchRoutes } = useRoutes();
  const { data: defaultStops } = useOptimizationStops();
  const { data: warehouse } = useWarehouse();
  const { data: drivers } = useDrivers();

  // Active Tab: 'upload' | 'active_routes'
  const [activeTab, setActiveTab] = useState('upload');

  // Excel Workflow States:
  // step: 'upload' -> 'preview' -> 'visualize'
  const [workflowStep, setWorkflowStep] = useState('upload');
  const [uploadedRows, setUploadedRows] = useState([]);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Filter states for active routes list
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const handleCancelRoute = async (routeId) => {
    try {
      await updateDocument('routes', routeId, { status: 'cancelled' });
      toast.info('Route cancelled');
      refetchRoutes?.();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredRoutes = useMemo(() => {
    let result = routes || [];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (r) => r.name?.toLowerCase().includes(q) || r.code?.toLowerCase().includes(q)
      );
    }
    if (statusFilter) result = result.filter((r) => r.status === statusFilter);
    return result;
  }, [routes, search, statusFilter]);

  // Handle Excel Parsed Result
  const handleExcelParsed = (parseResult) => {
    if (!parseResult) {
      setUploadedRows([]);
      setWorkflowStep('upload');
      return;
    }
    const allRows = [...parseResult.validRows, ...parseResult.invalidRows];
    setUploadedRows(allRows);
    setWorkflowStep('preview');
    toast.success(`Loaded ${allRows.length} delivery locations from Excel.`);
  };

  // Handle Optimization Execution
  const handleRunOptimization = async (config) => {
    setIsOptimizing(true);
    try {
      // Validate that stops have locations
      const validStops = config.stops.filter((s) => s.lat != null && s.lng != null);
      if (validStops.length === 0) {
        toast.error('All delivery locations must have valid coordinates before optimization.');
        return;
      }

      const res = optimizeRoute({
        stops: validStops,
        warehouse: config.warehouse || warehouse,
        drivers: drivers || [],
        mode: config.mode,
        returnToDepot: config.returnToDepot,
      });

      if (res.success) {
        setOptimizationResult({
          ...res,
          returnToDepot: config.returnToDepot,
        });
        setWorkflowStep('visualize');
        toast.success(`AI TSP Optimization Complete — ${res.stops.length} stops sequenced!`);
      } else {
        toast.error(res.error || 'Optimization could not be completed.');
      }
    } catch (err) {
      toast.error(err.message || 'Error during route optimization.');
    } finally {
      setIsOptimizing(false);
    }
  };

  // Handle Route Saved & Dispatched
  const handleRouteSaved = () => {
    refetchRoutes?.();
    setActiveTab('active_routes');
    setWorkflowStep('upload');
    setUploadedRows([]);
    setOptimizationResult(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Routes & Optimization"
        subtitle="Upload delivery manifests, optimize road routes with AI, and dispatch to field drivers"
        actions={
          <div className="flex gap-2">
            <Button
              variant={activeTab === 'upload' ? 'primary' : 'secondary'}
              size="sm"
              icon={FileSpreadsheet}
              onClick={() => setActiveTab('upload')}
            >
              Excel Optimization
            </Button>
            <Button
              variant={activeTab === 'active_routes' ? 'primary' : 'secondary'}
              size="sm"
              icon={RouteIcon}
              onClick={() => setActiveTab('active_routes')}
            >
              Active Routes ({routes?.length || 0})
            </Button>
          </div>
        }
      />

      {/* TAB 1: EXCEL OPTIMIZATION WORKFLOW */}
      {activeTab === 'upload' && (
        <div className="space-y-6">
          {/* Breadcrumb Steps */}
          <div className="flex items-center gap-3 border-b border-slate-200 pb-3 text-xs font-semibold dark:border-white/10">
            <button
              type="button"
              onClick={() => setWorkflowStep('upload')}
              className={`flex items-center gap-1.5 transition-colors ${
                workflowStep === 'upload' ? 'text-primary' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px]">1</span>
              Upload Excel
            </button>
            <ArrowRight size={12} className="text-slate-300" />
            <button
              type="button"
              disabled={uploadedRows.length === 0}
              onClick={() => setWorkflowStep('preview')}
              className={`flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                workflowStep === 'preview' ? 'text-primary' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px]">2</span>
              Verify Locations & Settings
            </button>
            <ArrowRight size={12} className="text-slate-300" />
            <button
              type="button"
              disabled={!optimizationResult}
              onClick={() => setWorkflowStep('visualize')}
              className={`flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                workflowStep === 'visualize' ? 'text-primary' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px]">3</span>
              Google Maps & Driver Dispatch
            </button>
          </div>

          {/* Step 1: Upload */}
          {workflowStep === 'upload' && (
            <Card>
              <CardHeader
                title="Upload Delivery Manifest"
                subtitle="Import customer locations, addresses, and delivery time windows from an Excel sheet"
              />
              <ExcelUploader
                onParsed={handleExcelParsed}
                onError={(msg) => toast.error(msg)}
              />
            </Card>
          )}

          {/* Step 2: Location Preview & Verification */}
          {workflowStep === 'preview' && (
            <Card>
              <CardHeader
                title="Delivery Locations & Route Settings"
                subtitle="Verify coordinates, configure starting point, and run AI route optimization"
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={RotateCcw}
                    onClick={() => {
                      setWorkflowStep('upload');
                      setUploadedRows([]);
                    }}
                  >
                    Upload Another File
                  </Button>
                }
              />
              <LocationPreviewTable
                rows={uploadedRows}
                warehouse={warehouse}
                drivers={drivers}
                onUpdateRows={setUploadedRows}
                onOptimize={handleRunOptimization}
                isOptimizing={isOptimizing}
              />
            </Card>
          )}

          {/* Step 3: Google Maps Visualizer & Dispatch */}
          {workflowStep === 'visualize' && optimizationResult && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setWorkflowStep('preview')}
                >
                  ← Back to Locations Table
                </Button>
              </div>

              <RouteOptimizationVisualizer
                optimizationResult={optimizationResult}
                warehouse={optimizationResult.warehouse || warehouse}
                drivers={drivers}
                onSaved={handleRouteSaved}
                onReset={() => {
                  setWorkflowStep('preview');
                  setOptimizationResult(null);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE ROUTES MANAGEMENT */}
      {activeTab === 'active_routes' && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search active routes..."
              className="max-w-md"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'in_progress', label: 'In Progress' },
                { value: 'assigned', label: 'Assigned' },
                { value: 'completed', label: 'Completed' },
                { value: 'pending', label: 'Pending' },
              ]}
              placeholder="All statuses"
              className="sm:w-48"
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : filteredRoutes.length === 0 ? (
            <EmptyState
              icon={RouteIcon}
              title="No routes found"
              description="Upload an Excel file to optimize and create new delivery routes."
              action={
                <Button icon={FileSpreadsheet} onClick={() => setActiveTab('upload')}>
                  Optimize New Route
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredRoutes.map((route, i) => (
                <motion.div
                  key={route.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card hover className="p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-primary/10">
                          <RouteIcon className="text-primary" size={22} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                              {route.name}
                            </h3>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium text-slate-500 dark:bg-white/10 dark:text-slate-400">
                              {route.code || route.id}
                            </span>
                            {route.optimized && (
                              <Badge color="success">
                                <CheckCircle2 size={12} /> {route.optimizationType || 'Optimized'}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <MapPin size={13} /> {route.region || 'Delhi NCR / Kolkata'}
                            </span>
                            <span>{formatDistance(route.distance)}</span>
                            <span>{formatDuration(Math.round((route.duration || 0) / 60))}</span>
                            <span>{route.stops || route.stopOrder?.length || 0} stops</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {route.driver ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={route.driver.name} size="sm" />
                            <div className="text-left">
                              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                {route.driver.name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {route.driver.vehicle || 'Assigned Driver'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-400">Unassigned</span>
                        )}
                        <StatusBadge status={route.status || 'pending'} />
                        {route.status !== 'cancelled' && (
                          <Button size="xs" variant="ghost" onClick={() => handleCancelRoute(route.id)}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
