import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * Premium stat card with icon, value, and trend
 */
export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel,
  color = 'primary',
  loading = false,
  className = '',
  index = 0,
}) {
  const colorClasses = {
    primary: 'bg-primary/10 text-primary',
    secondary: 'bg-secondary/10 text-secondary',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    warning: 'bg-warning/10 text-warning',
  };

  if (loading) {
    return (
      <div className="card p-5">
        <div className="skeleton mb-3 h-3 w-1/2" />
        <div className="skeleton h-8 w-2/3" />
        <div className="skeleton mt-3 h-3 w-1/3" />
      </div>
    );
  }

  const trendPositive = trend >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className={`card card-hover p-5 ${className}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {value}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorClasses[color]}`}>
          <Icon size={22} />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-3 flex items-center gap-1.5">
          <span
            className={`flex items-center text-xs font-semibold ${
              trendPositive ? 'text-success' : 'text-danger'
            }`}
          >
            {trendPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {Math.abs(trend)}%
          </span>
          <span className="text-xs text-slate-400">{trendLabel || 'vs last week'}</span>
        </div>
      )}
    </motion.div>
  );
}
