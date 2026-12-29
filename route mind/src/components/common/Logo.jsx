import { motion } from 'framer-motion';
import { Navigation } from 'lucide-react';

/**
 * RouteMind AI logo component
 */
export default function Logo({ size = 'md', showText = true, className = '' }) {
  const sizes = {
    sm: { container: 'h-8 w-8', icon: 18, text: 'text-lg' },
    md: { container: 'h-10 w-10', icon: 22, text: 'text-xl' },
    lg: { container: 'h-12 w-12', icon: 26, text: 'text-2xl' },
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ rotate: 180, scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 200 }}
        className={`flex items-center justify-center rounded-xl bg-gradient-primary shadow-glow ${sizes[size].container}`}
      >
        <Navigation size={sizes[size].icon} className="text-white" />
      </motion.div>
      {showText && (
        <div>
          <span
            className={`font-display font-bold text-slate-900 dark:text-white ${sizes[size].text}`}
          >
            RouteMind
          </span>
          <span className="text-gradient font-semibold"> AI</span>
        </div>
      )}
    </div>
  );
}
