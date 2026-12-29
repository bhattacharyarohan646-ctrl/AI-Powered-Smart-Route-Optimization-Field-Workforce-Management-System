import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search as SearchIcon,
  Users,
  UserRound,
  Route as RouteIcon,
  Package,
  FileText,
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Star,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import EmptyState from '../../components/ui/EmptyState';
import SearchInput from '../../components/ui/SearchInput';
import StatusBadge from '../../components/ui/StatusBadge';
import { useGlobalSearch } from '../../hooks';
import { renderSearchRow } from './SearchRow';

const CATEGORIES = [
  { key: 'all', label: 'All', icon: SearchIcon },
  { key: 'drivers', label: 'Drivers', icon: Users },
  { key: 'customers', label: 'Customers', icon: UserRound },
  { key: 'routes', label: 'Routes', icon: RouteIcon },
  { key: 'deliveries', label: 'Deliveries', icon: Package },
  { key: 'reports', label: 'Reports', icon: FileText },
];

/**
 * Global Search — drivers, customers, routes, deliveries and reports.
 */
export default function GlobalSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [category, setCategory] = useState('all');
  const navigate = useNavigate();
  const { data, isLoading } = useGlobalSearch(query);

  const setQuery = (value) => {
    if (value.trim()) setSearchParams({ q: value.trim() });
    else setSearchParams({});
  };

  const counts = useMemo(
    () => ({
      drivers: data?.drivers?.length || 0,
      customers: data?.customers?.length || 0,
      routes: data?.routes?.length || 0,
      deliveries: data?.deliveries?.length || 0,
      reports: data?.reports?.length || 0,
    }),
    [data]
  );

  const results = useMemo(() => {
    if (!data) return [];
    switch (category) {
      case 'drivers': return data.drivers;
      case 'customers': return data.customers;
      case 'routes': return data.routes;
      case 'deliveries': return data.deliveries;
      case 'reports': return data.reports;
      default:
        return [
          ...data.drivers,
          ...data.customers,
          ...data.routes,
          ...data.deliveries,
          ...data.reports,
        ];
    }
  }, [data, category]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Search"
        subtitle="Search across drivers, customers, routes, deliveries and reports"
      />

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search drivers, customers, routes, deliveries, reports..."
        className="max-w-2xl"
        autoFocus
      />

      {/* Category chips */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => {
          const count = c.key === 'all' ? data?.total || 0 : counts[c.key] || 0;
          const active = category === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-primary text-white shadow-soft'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-primary/40 dark:border-white/10 dark:bg-dark-card dark:text-slate-300'
              }`}
            >
              <c.icon size={15} />
              {c.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20' : 'bg-slate-100 dark:bg-white/10'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {!query.trim() ? (
        <EmptyState
          icon={SearchIcon}
          title="Start typing to search"
          description="Search your fleet, customers, routes, deliveries and reports in one place."
        />
      ) : isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}</div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title={`No results for "${query}"`}
          description="Try a different keyword or check the spelling."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {results.length} result{results.length === 1 ? '' : 's'} for{" "}
            <span className="font-medium text-slate-800 dark:text-white">"{query}"</span>
          </p>
          {results.map((item, i) => renderSearchRow(item, i, navigate))}
        </div>
      )}
    </div>
  );
}