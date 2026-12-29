import { getInitials } from '../../utils/formatters';

/**
 * User avatar with initials fallback
 */
export default function Avatar({
  name = '',
  src,
  size = 'md',
  className = '',
  status,
  ...props
}) {
  const sizes = {
    xs: 'h-8 w-8 text-xs',
    sm: 'h-10 w-10 text-sm',
    md: 'h-12 w-12 text-base',
    lg: 'h-16 w-16 text-xl',
    xl: 'h-20 w-20 text-2xl',
  };

  const statusColors = {
    online: 'bg-success',
    offline: 'bg-slate-400',
    busy: 'bg-warning',
    away: 'bg-warning',
  };

  return (
    <div className="relative inline-flex" {...props}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`rounded-full object-cover ${sizes[size]} ${className}`}
        />
      ) : (
        <div
          className={`
            flex items-center justify-center rounded-full bg-gradient-primary
            font-semibold text-white ${sizes[size]} ${className}
          `}
        >
          {getInitials(name) || 'RM'}
        </div>
      )}
      {status && (
        <span
          className={`absolute right-0 bottom-0 h-3 w-3 rounded-full ring-2 ring-white dark:ring-dark ${
            statusColors[status] || statusColors.online
          }`}
        />
      )}
    </div>
  );
}
