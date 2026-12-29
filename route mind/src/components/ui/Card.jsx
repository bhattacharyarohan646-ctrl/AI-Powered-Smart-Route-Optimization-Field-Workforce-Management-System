import { motion } from 'framer-motion';

/**
 * Premium Card component with hover lift and glow
 */
export default function Card({
  children,
  className = '',
  hover = false,
  glow = false,
  onClick,
  ...props
}) {
  return (
    <motion.div
      whileHover={hover ? { y: -4 } : undefined}
      className={`
        rounded-2xl border border-slate-200/70 bg-white shadow-soft
        transition-all duration-300 dark:border-white/[0.06] dark:bg-dark-card
        ${hover ? 'cursor-pointer hover:shadow-card hover:border-primary/30' : ''}
        ${glow ? 'shadow-glow' : ''}
        ${className}
      `}
      onClick={onClick}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`mb-5 flex items-start justify-between ${className}`}>
      <div>
        {title && (
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>
        )}
        {subtitle && (
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={className}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`mt-5 border-t border-slate-100 pt-4 dark:border-white/5 ${className}`}>
      {children}
    </div>
  );
}
