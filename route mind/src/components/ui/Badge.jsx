import { STATUS_COLORS } from '../../constants/status';

/**
 * Status/color badge component
 * color: success, danger, warning, primary, secondary, default
 */
const BADGE_COLORS = {
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
  warning: 'bg-warning/10 text-warning',
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  default: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  info: 'bg-sky-100 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
};

const DOT_COLORS = {
  success: 'bg-success',
  danger: 'bg-danger',
  warning: 'bg-warning',
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  default: 'bg-slate-400',
  info: 'bg-sky-500',
};

export default function Badge({
  children,
  color = 'default',
  dot = false,
  className = '',
  status,
  ...props
}) {
  // If status key provided, map to color
  const resolvedColor = status ? STATUS_COLORS[status] || 'default' : color;

  return (
    <span
      className={`badge ${BADGE_COLORS[resolvedColor] || BADGE_COLORS.default} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[resolvedColor] || DOT_COLORS.default}`}
        />
      )}
      {children}
    </span>
  );
}
