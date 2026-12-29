import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { usePWA } from '../../pwa/usePWA';
import { useState } from 'react';

export default function OfflineBanner() {
  const { isOffline, pendingSyncCount, triggerSync } = usePWA();
  const [syncing, setSyncing] = useState(false);
  const [syncedRecently, setSyncedRecently] = useState(false);

  const handleManualSync = async () => {
    if (isOffline) return;
    setSyncing(true);
    const res = await triggerSync();
    setSyncing(false);
    if (res.processed > 0) {
      setSyncedRecently(true);
      setTimeout(() => setSyncedRecently(false), 4000);
    }
  };

  return (
    <AnimatePresence>
      {(isOffline || pendingSyncCount > 0 || syncedRecently) && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.25 }}
          className="sticky top-16 z-20 w-full px-4 py-2 text-xs font-medium backdrop-blur-md shadow-sm border-b"
          style={{
            backgroundColor: isOffline
              ? 'rgba(239, 68, 68, 0.12)'
              : syncedRecently
              ? 'rgba(34, 197, 94, 0.12)'
              : 'rgba(245, 158, 11, 0.12)',
            borderColor: isOffline
              ? 'rgba(239, 68, 68, 0.25)'
              : syncedRecently
              ? 'rgba(34, 197, 94, 0.25)'
              : 'rgba(245, 158, 11, 0.25)',
            color: isOffline
              ? '#EF4444'
              : syncedRecently
              ? '#22C55E'
              : '#F59E0B',
          }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {isOffline ? (
                <WifiOff size={15} className="animate-pulse flex-shrink-0" />
              ) : syncedRecently ? (
                <CheckCircle2 size={15} className="flex-shrink-0" />
              ) : (
                <RefreshCw size={14} className={`flex-shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              )}
              <span>
                {isOffline
                  ? `Offline Mode Active — Changes will sync automatically when back online${
                      pendingSyncCount > 0 ? ` (${pendingSyncCount} queued)` : ''
                    }`
                  : syncedRecently
                  ? 'All offline updates synced successfully!'
                  : `${pendingSyncCount} pending offline action${pendingSyncCount > 1 ? 's' : ''} queued.`}
              </span>
            </div>

            {!isOffline && pendingSyncCount > 0 && (
              <button
                onClick={handleManualSync}
                disabled={syncing}
                className="flex items-center gap-1.5 rounded-lg bg-warning/20 px-2.5 py-1 text-xs font-semibold text-warning hover:bg-warning/30 transition-colors"
              >
                <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
                Sync Now
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
