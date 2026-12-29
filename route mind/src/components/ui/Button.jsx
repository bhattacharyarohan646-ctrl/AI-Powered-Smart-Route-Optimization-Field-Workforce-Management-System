import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

/**
 * Premium Button component with ripple effect.
 * Variants: primary, secondary, ghost, danger, outline
 * Sizes: sm, md, lg
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  fullWidth = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const [ripples, setRipples] = useState([]);

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const variantClasses = {
    primary:
      'bg-gradient-primary text-white shadow-soft hover:shadow-hover hover:-translate-y-0.5',
    secondary:
      'border border-slate-200 bg-white text-slate-700 shadow-soft hover:bg-surface-hover dark:border-white/10 dark:bg-dark-card dark:text-slate-200 dark:hover:bg-white/5',
    ghost:
      'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
    danger:
      'bg-danger text-white shadow-soft hover:shadow-card hover:-translate-y-0.5',
    outline:
      'border-2 border-primary text-primary hover:bg-primary/5',
  };

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const ripple = { x, y, size, id: Date.now() };
    setRipples((prev) => [...prev, ripple]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== ripple.id));
    }, 600);
    onClick?.(e);
  };

  return (
    <motion.button
      type={type}
      whileTap={{ scale: loading || disabled ? 1 : 0.97 }}
      onClick={handleClick}
      disabled={loading || disabled}
      className={`
        relative inline-flex items-center justify-center gap-2 overflow-hidden
        rounded-xl font-medium transition-all duration-300
        focus:outline-none focus:ring-2 focus:ring-primary/40
        disabled:cursor-not-allowed disabled:opacity-60
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pointer-events-none absolute rounded-full bg-white/30"
          style={{
            width: r.size,
            height: r.size,
            left: r.x,
            top: r.y,
            transform: 'scale(0)',
            animation: 'ripple 0.6s ease-out forwards',
          }}
        />
      ))}
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      ) : (
        Icon && <Icon size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} />
      )}
      {children}
    </motion.button>
  );
}
