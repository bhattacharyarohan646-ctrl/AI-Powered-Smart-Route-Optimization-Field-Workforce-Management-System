import { motion } from 'framer-motion';

/**
 * Loading spinner
 * Sizes: sm, md, lg
 */
export default function Spinner({ size = 'md', className = '', color = 'primary' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',
  };

  const colors = {
    primary: 'border-primary border-t-transparent',
    secondary: 'border-secondary border-t-transparent',
    white: 'border-white border-t-transparent',
    current: 'border-current border-t-transparent',
  };

  return (
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
      className={`
        inline-block rounded-full
        ${sizes[size]}
        ${colors[color] || colors.primary}
        ${className}
      `}
    />
  );
}
