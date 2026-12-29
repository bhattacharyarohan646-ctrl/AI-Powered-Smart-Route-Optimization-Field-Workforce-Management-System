import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X, RotateCcw, Check } from 'lucide-react';
import Button from './Button';
import Badge from './Badge';
import { STATUS_LABELS } from '../../constants/status';
import { DELIVERY_PRIORITY_LABELS } from '../../constants/optimization';

export default function FilterPanel({ filters = {}, onChange, onReset, onApply, options = {}, activeCount = 0, label = 'Filters', className = '' }) {
  const [open, setOpen] = useState(false);
  const set = (key) => (e) => onChange(key, e.target.value);
  const close = () => setOpen(false);
  const apply = () => { onApply?.(); close(); };
  const reset = () => onReset?.();
  const statuses = Object.entries(STATUS_LABELS).map(([value, l]) => ({ value, label: l }));
  const priorities = Object.entries(DELIVERY_PRIORITY_LABELS).map(([value, l]) => ({ value, label: l }));
  const fieldCls = 'input';
  const opts = (arr) => (arr || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-soft transition-all hover:border-primary/40 hover:text-slate-900 dark:border-white/10 dark:bg-dark-card dark:text-slate-300 dark:hover:text-white ${className}`}>
        <SlidersHorizontal size={16} />
        {label}
        {activeCount > 0 && <Badge color="primary" className="ml-1">{activeCount}</Badge>}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200/60 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-card">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={18} className="text-primary" />
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Filter {label}</h3>
                </div>
                <button onClick={close} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/5 dark:hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Date Range</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">From</label>
                      <input type="date" className={fieldCls} value={filters.fromDate || ''} onChange={set('fromDate')} />
                    </div>
                    <div>
                      <label className="label">To</label>
                      <input type="date" className={fieldCls} value={filters.toDate || ''} onChange={set('toDate')} />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Entities</p>
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="label">Driver</label>
                      <select className={fieldCls} value={filters.driver || ''} onChange={set('driver')}>
                        <option value="">All drivers</option>
                        {opts(options.drivers)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Customer</label>
                      <select className={fieldCls} value={filters.customer || ''} onChange={set('customer')}>
                        <option value="">All customers</option>
                        {opts(options.customers)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Vehicle</label>
                      <select className={fieldCls} value={filters.vehicle || ''} onChange={set('vehicle')}>
                        <option value="">All vehicles</option>
                        {opts(options.vehicles)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Status</p>
                  <select className={fieldCls} value={filters.status || ''} onChange={set('status')}>
                    <option value="">All statuses</option>
                    {opts(statuses)}
                  </select>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Priority</p>
                  <select className={fieldCls} value={filters.priority || ''} onChange={set('priority')}>
                    <option value="">All priorities</option>
                    {opts(priorities)}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 dark:border-white/5">
                <Button variant="ghost" icon={RotateCcw} onClick={reset}>Reset</Button>
                <div className="flex items-center gap-3">
                  <Button variant="secondary" onClick={close}>Cancel</Button>
                  <Button icon={Check} onClick={apply}>Apply Filters</Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
