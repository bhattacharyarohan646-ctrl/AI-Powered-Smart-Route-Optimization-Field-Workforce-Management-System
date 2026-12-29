import { motion } from 'framer-motion';

/**
 * Animated progress bar
 */
export default function ProgressBar({ value = 0, color = 'primary', className = '', showLabel = false }) {
  const colors = {
    primary: 'bg-gradient-primary',
    secondary: 'bg-gradient-to-r from-secondary to-primary',
    success: 'bg-success',
    danger: 'bg-danger',
    warning: 'bg-warning',
  };

  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={`w-full ${className}`}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${colors[color] || colors.primary}`}
        />
      </div>
      {showLabel && (
        <div className="mt-1 text-right text-xs font-medium text-slate-500">
          {clamped.toFixed(0)}%
        </div>
      )}
    </div>
  );
}
