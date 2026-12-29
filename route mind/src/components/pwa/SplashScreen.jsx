import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navigation, Cpu } from 'lucide-react';

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Only show once per browser session
    const hasShown = sessionStorage.getItem('routemind_splash_shown');
    if (hasShown) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem('routemind_splash_shown', 'true');
    }, 950);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0B1120] text-white select-none overflow-hidden"
        >
          {/* Ambient background orbs */}
          <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-primary/20 blur-[90px]" />
          <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-blue-600/20 blur-[90px]" />

          <div className="relative flex flex-col items-center">
            {/* Animated glowing radar rings */}
            <div className="relative flex h-24 w-24 items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.4, 1.8], opacity: [0.6, 0.2, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-3xl border border-primary/40 bg-primary/10"
              />
              <motion.div
                animate={{ scale: [1, 1.25, 1.5], opacity: [0.8, 0.3, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.5, ease: 'easeOut' }}
                className="absolute inset-0 rounded-3xl border border-blue-400/30"
              />

              {/* Logo Core */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4 }}
                className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary via-blue-600 to-indigo-500 shadow-xl shadow-primary/30 ring-1 ring-white/20"
              >
                <Navigation size={38} className="text-white transform -rotate-12 filter drop-shadow-md" />
              </motion.div>
            </div>

            {/* Title & Badge */}
            <motion.div
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="mt-6 flex flex-col items-center text-center"
            >
              <h1 className="font-display text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                RouteMind <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">AI</span>
              </h1>
              <p className="mt-1 text-xs text-slate-400 font-medium tracking-wide">
                Smart Route Optimization & Workforce
              </p>
            </motion.div>

            {/* Bottom loader */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-8 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 backdrop-blur-md"
            >
              <Cpu size={14} className="text-primary-light animate-spin" />
              <span className="text-[11px] text-slate-300 font-medium">Initializing AI Engine & PWA...</span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
