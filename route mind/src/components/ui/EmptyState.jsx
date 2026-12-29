import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';

/**
 * Empty state placeholder
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No data available',
  description,
  action,
  className = '',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-white/10 ${className}`}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary/10">
        <Icon className="text-primary" size={28} />
      </div>
      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}
