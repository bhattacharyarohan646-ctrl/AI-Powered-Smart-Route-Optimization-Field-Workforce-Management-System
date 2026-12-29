import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Smartphone, Zap, WifiOff, Bell, Share2 } from 'lucide-react';
import { usePWA } from '../../pwa/usePWA';

export default function PwaInstallPrompt() {
  const { isInstallable, isInstalled, promptInstall } = usePWA();
  const [dismissed, setDismissed] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Check if dismissed recently
    const dismissedUntil = localStorage.getItem('routemind_pwa_dismissed');
    if (dismissedUntil && Date.now() < Number(dismissedUntil)) {
      setDismissed(true);
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    const isStandalone = window.navigator.standalone;
    if (isAppleDevice && !isStandalone) {
      setIsIOS(true);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    // Dismiss for 2 days
    localStorage.setItem('routemind_pwa_dismissed', String(Date.now() + 2 * 24 * 60 * 60 * 1000));
  };

  const handleInstallClick = async () => {
    if (navigator.vibrate) navigator.vibrate([15]);
    if (isIOS) {
      setShowIOSInstructions(true);
    } else {
      await promptInstall();
    }
  };

  // Do not display if installed or user dismissed
  if (isInstalled || dismissed) return null;
  if (!isInstallable && !isIOS) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-md md:bottom-6 md:right-6 md:left-auto"
      >
        <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur-2xl dark:border-primary/40 dark:bg-dark-card/95">
          {/* Subtle glowing ambient accent */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />

          <button
            onClick={handleDismiss}
            className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            title="Dismiss"
          >
            <X size={16} />
          </button>

          <div className="flex items-start gap-3.5">
            <div className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-blue-700 shadow-md ring-1 ring-white/20">
              <img
                src="/icons/icon-192x192.png"
                alt="RouteMind AI"
                className="h-10 w-10 object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              <Smartphone className="absolute h-6 w-6 text-white/90" />
            </div>

            <div className="flex-1 pr-4">
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-sm font-semibold text-white">
                  Install RouteMind AI
                </h3>
                <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-blue-300">
                  PWA
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                Install as a native app for faster access, offline route caching, and instant dispatches.
              </p>

              {/* Feature pills */}
              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5">
                  <Zap size={11} className="text-amber-400" /> Fast Launch
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5">
                  <WifiOff size={11} className="text-emerald-400" /> Offline Maps
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5">
                  <Bell size={11} className="text-primary-light" /> Push Alerts
                </span>
              </div>
            </div>
          </div>

          {/* iOS Instructions modal / expander */}
          {showIOSInstructions && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-3 rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs text-slate-200"
            >
              <p className="font-medium">To install on iPhone / iPad:</p>
              <ol className="mt-1 list-decimal pl-4 space-y-1 text-slate-300">
                <li>Tap the <Share2 size={12} className="inline text-blue-400" /> <b>Share</b> button in Safari toolbar.</li>
                <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
                <li>Tap <b>Add</b> in the top-right corner.</li>
              </ol>
            </motion.div>
          )}

          <div className="mt-3.5 flex items-center justify-end gap-2 pt-1 border-t border-white/10">
            <button
              onClick={handleDismiss}
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Maybe later
            </button>
            <button
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-primary-hover active:scale-95 transition-all"
            >
              <Download size={14} />
              {isIOS ? 'Instructions' : 'Install App'}
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
