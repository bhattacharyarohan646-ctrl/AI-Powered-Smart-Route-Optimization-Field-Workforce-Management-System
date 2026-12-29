import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_TYPES = {
  success: {
    icon: CheckCircle2,
    color: 'text-success',
    bg: 'bg-success/10',
  },
  error: {
    icon: XCircle,
    color: 'text-danger',
    bg: 'bg-danger/10',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-warning',
    bg: 'bg-warning/10',
  },
  info: {
    icon: Info,
    color: 'text-primary',
    bg: 'bg-primary/10',
  },
};

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = ++toastId;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg, dur) => showToast(msg, 'success', dur),
      error: (msg, dur) => showToast(msg, 'error', dur),
      warning: (msg, dur) => showToast(msg, 'warning', dur),
      info: (msg, dur) => showToast(msg, 'info', dur),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast container */}
      <div className="pointer-events-none fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-3">
        <AnimatePresence>
          {toasts.map((t) => {
            const config = TOAST_TYPES[t.type] || TOAST_TYPES.info;
            const Icon = config.icon;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: 60, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 60, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 shadow-card backdrop-blur-xl dark:border-white/10 dark:bg-dark-card/95"
              >
                <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${config.bg}`}>
                  <Icon className={`h-4.5 w-4.5 ${config.color}`} size={18} />
                </div>
                <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{t.message}</p>
                <button
                  onClick={() => removeToast(t.id)}
                  className="text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
