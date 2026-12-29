import { motion } from 'framer-motion';
import Logo from './Logo';

/**
 * Full-screen loading indicator
 */
export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-surface dark:bg-dark">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Logo size="lg" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mt-6 flex items-center gap-2"
      >
        <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
        <span
          className="h-2 w-2 animate-bounce rounded-full bg-secondary"
          style={{ animationDelay: '0.15s' }}
        />
        <span
          className="h-2 w-2 animate-bounce rounded-full bg-primary"
          style={{ animationDelay: '0.3s' }}
        />
      </motion.div>
    </div>
  );
}
