import { motion } from 'framer-motion';

/**
 * Animated toggle switch
 */
export default function Toggle({ checked, onChange, label, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onChange?.(!checked)}
      className={`flex items-center gap-3 ${className}`}
    >
      <motion.div
        animate={{ backgroundColor: checked ? '#2563EB' : '#cbd5e1' }}
        className={`relative h-6 w-11 rounded-full transition-colors dark:bg-white/10`}
      >
        <motion.div
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-[3px] left-0 h-5 w-5 rounded-full bg-white shadow-md"
        />
      </motion.div>
      {label && (
        <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
      )}
    </button>
  );
}
