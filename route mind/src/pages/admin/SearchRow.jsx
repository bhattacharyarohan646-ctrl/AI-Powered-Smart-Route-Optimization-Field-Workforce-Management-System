import { motion } from 'framer-motion';
import { Route as RouteIcon, Package, FileText, ArrowRight, Mail, Phone, MapPin, Star } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import StatusBadge from '../../components/ui/StatusBadge';

/**
 * Renders a single global-search result row for a given entity type.
 */
export function renderSearchRow(item, index, navigate) {
  if (!item?.type) return null;

  let row = null;
  switch (item.type) {
    case 'driver':
      row = (
        <>
          <Avatar name={item.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{item.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="flex items-center gap-1"><Mail size={12} /> {item.email}</span>
              <span className="flex items-center gap-1"><Phone size={12} /> {item.phone}</span>
              <span className="flex items-center gap-1"><MapPin size={12} /> {item.plate}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Star size={12} className="fill-warning text-warning" /> {item.rating}
            </span>
            <StatusBadge status={item.status} />
          </div>
        </>
      );
      break;

    case 'customer':
      row = (
        <>
          <Avatar name={item.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{item.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="flex items-center gap-1"><Mail size={12} /> {item.email}</span>
              <span className="flex items-center gap-1"><Phone size={12} /> {item.phone}</span>
              <span className="flex items-center gap-1"><MapPin size={12} /> {item.address}</span>
            </p>
          </div>
          <Badge color={item.status === 'active' ? 'success' : 'default'} dot>{item.status}</Badge>
        </>
      );
      break;

    case 'route':
      row = (
        <>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <RouteIcon size={16} className="text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{item.name}</p>
            <p className="mt-0.5 text-xs text-slate-400">{item.code} · {item.region} · {item.completedStops}/{item.stops} stops</p>
          </div>
          <StatusBadge status={item.status} />
        </>
      );
      break;

    case 'delivery':
      row = (
        <>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/10">
            <Package size={16} className="text-secondary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{item.orderId} · {item.customer}</p>
            <p className="mt-0.5 truncate text-xs text-slate-400">{item.driverName} · {item.address}</p>
          </div>
          <StatusBadge status={item.status} />
        </>
      );
      break;

    case 'report':
      row = (
        <>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/10">
            <FileText size={16} className="text-warning" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{item.title}</p>
            <p className="mt-0.5 text-xs text-slate-400">{item.type} · {item.period}</p>
          </div>
          <Badge color="primary">{item.size}</Badge>
        </>
      );
      break;

    default:
      return null;
  }

  const openResult = (item) => {
    switch (item.type) {
      case 'driver': navigate('/admin/salesmen'); break;
      case 'customer': navigate('/admin/customers'); break;
      case 'route': navigate('/admin/routes'); break;
      case 'delivery': navigate('/admin/assignments'); break;
      case 'report': navigate('/admin/reports'); break;
      default: break;
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
      <Card hover className="p-4">
        <button onClick={() => openResult(item)} className="flex w-full items-center gap-4 text-left">
          {row}
          <ArrowRight size={16} className="flex-shrink-0 text-slate-300" />
        </button>
      </Card>
    </motion.div>
  );
}