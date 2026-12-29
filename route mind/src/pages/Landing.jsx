import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  BrainCircuit,
  Navigation,
  MapPin,
  Users,
  BarChart3,
  Shield,
  Zap,
  Clock,
  Truck,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_ROUTES, getNavItems } from '../constants/navigation';

/**
 * Public landing page
 */
export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleCTA = () => {
    if (user) {
      navigate(DEFAULT_ROUTES[user?.role] || '/customer');
    } else {
      navigate('/login');
    }
  };

  const features = [
    {
      icon: BrainCircuit,
      title: 'AI Route Optimization',
      desc: 'Machine learning algorithms that optimize delivery routes for maximum efficiency.',
    },
    {
      icon: MapPin,
      title: 'Real-time GPS Tracking',
      desc: 'Live tracking of your entire fleet with precise location updates.',
    },
    {
      icon: Users,
      title: 'Workforce Management',
      desc: 'Manage drivers, attendance, assignments, and performance in one place.',
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      desc: 'Deep insights into delivery performance, costs, and efficiency.',
    },
    {
      icon: Clock,
      title: 'Smart ETA Predictions',
      desc: 'Accurate delivery time estimates powered by historical data.',
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      desc: 'Role-based access control and secure data handling out of the box.',
    },
  ];

  const stats = [
    { value: '40%', label: 'Cost Reduction' },
    { value: '99.9%', label: 'Uptime' },
    { value: '10k+', label: 'Active Users' },
    { value: '2M+', label: 'Deliveries' },
  ];

  return (
    <div className="min-h-screen bg-surface dark:bg-dark">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-slate-200/50 bg-white/70 backdrop-blur-xl dark:border-white/5 dark:bg-dark/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo size="sm" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <button onClick={handleCTA} className="btn-primary">
                Go to Dashboard
              </button>
            ) : (
              <>
                <button onClick={() => navigate('/login')} className="btn-ghost">
                  Sign In
                </button>
                <button onClick={() => navigate('/register')} className="btn-primary">
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="bg-orb left-1/4 top-0 h-96 w-96 bg-primary/10" />
        <div className="bg-orb right-1/4 top-1/3 h-80 w-80 bg-secondary/10" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
              <Zap size={14} />
              AI-Powered Logistics Platform
            </span>
            <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-tight text-slate-900 dark:text-white sm:text-6xl">
              Smart Routes.{' '}
              <span className="text-gradient">Smarter Workforce.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-500 dark:text-slate-400">
              RouteMind AI helps logistics teams optimize routes, track field
              workers in real-time, and deliver exceptional customer experiences
              — all powered by artificial intelligence.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button onClick={handleCTA} className="btn-primary px-8 py-3 text-base">
                Start Free Trial
                <ArrowRight size={18} />
              </button>
              <button
                onClick={() => navigate('/register')}
                className="btn-secondary px-8 py-3 text-base"
              >
                <Truck size={18} />
                Book a Demo
              </button>
            </div>

            {/* Stats */}
            <div className="mt-16 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <p className="font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
                    {s.value}
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {s.label}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200/50 bg-white py-20 dark:border-white/5 dark:bg-dark/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
              Everything you need to{' '}
              <span className="text-gradient">deliver better</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-slate-500 dark:text-slate-400">
              A complete platform for field workforce management, route
              optimization, and logistics intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card card-hover"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary/10">
                  <f.icon className="text-primary" size={24} />
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {f.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden py-20">
        <div className="absolute inset-0 bg-gradient-primary opacity-90" />
        <div className="bg-grid absolute inset-0" />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Ready to transform your logistics?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">
              Join thousands of organizations using RouteMind AI to optimize
              routes and manage their field workforce.
            </p>
            <button
              onClick={handleCTA}
              className="mt-8 rounded-xl bg-white px-8 py-3 text-base font-semibold text-primary shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Get Started Now
            </button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 py-10 dark:border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <Logo size="sm" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} RouteMind AI. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <span className="cursor-pointer hover:text-primary">Privacy</span>
            <span className="cursor-pointer hover:text-primary">Terms</span>
            <span className="cursor-pointer hover:text-primary">Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
