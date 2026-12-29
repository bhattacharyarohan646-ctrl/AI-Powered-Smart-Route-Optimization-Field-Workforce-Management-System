import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';

/**
 * Auth pages layout with split-screen premium design
 */
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-surface dark:bg-dark">
      {/* Left brand panel (hidden on mobile) */}
      <div className="relative hidden w-1/2 overflow-hidden bg-dark lg:block">
        <div className="absolute inset-0 bg-gradient-primary opacity-90" />
        <div className="bg-grid absolute inset-0" />
        <div className="bg-orb left-1/4 top-1/4 h-72 w-72 bg-white/10" />
        <div className="bg-orb bottom-1/4 right-1/4 h-64 w-64 bg-secondary/20" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <Logo showText size="md" />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h1 className="font-display text-4xl font-bold leading-tight text-white">
              Smart Routes.
              <br />
              <span className="text-white/80">Smarter Workforce.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-white/70">
              AI-powered route optimization and field workforce management for
              modern logistics teams.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {['AI Route Optimization', 'Real-time GPS', 'Analytics'].map((f) => (
                <span
                  key={f}
                  className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white/80 backdrop-blur-sm"
                >
                  {f}
                </span>
              ))}
            </div>
          </motion.div>

          <p className="text-sm text-white/50">
            © {new Date().getFullYear()} RouteMind AI. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="relative flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="absolute right-6 top-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo size="md" />
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
