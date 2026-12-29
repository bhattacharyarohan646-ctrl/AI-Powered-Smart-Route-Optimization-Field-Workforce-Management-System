import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Sparkles } from 'lucide-react';
import { usePWA } from '../../pwa/usePWA';

export default function PwaUpdateNotification() {
  const { updateAvailable, updateApp } = usePWA();

  if (!updateAvailable) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-sm md:bottom-6 md:right-6 md:left-auto"
      >
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary-light">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Update Ready</p>
              <p className="text-[11px] text-slate-300">A new version of RouteMind AI is available.</p>
            </div>
          </div>
          <button
            onClick={updateApp}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white shadow hover:bg-primary-hover active:scale-95 transition-all"
          >
            <RefreshCw size={13} />
            Update
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
