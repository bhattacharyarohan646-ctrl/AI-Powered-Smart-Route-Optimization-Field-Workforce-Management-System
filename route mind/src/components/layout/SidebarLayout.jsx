import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';
import OfflineBanner from '../pwa/OfflineBanner';
import PwaInstallPrompt from '../pwa/PwaInstallPrompt';
import PwaUpdateNotification from '../pwa/PwaUpdateNotification';
import FloatingAssistant from '../assistant/FloatingAssistant';
import { useSidebar } from '../../context/SidebarContext';

/**
 * Layout wrapper with sidebar + navbar + mobile bottom navigation + PWA status
 */
export default function SidebarLayout() {
  const { collapsed, toggleMobile } = useSidebar();

  return (
    <div className="min-h-screen bg-surface dark:bg-dark">
      {/* Ambient background orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="bg-orb left-[-100px] top-[-100px] h-80 w-80 bg-primary/[0.07]" />
        <div className="bg-orb right-[-150px] bottom-[-100px] h-96 w-96 bg-secondary/[0.07]" />
      </div>

      <Sidebar />

      <div
        className={`relative z-10 flex min-h-screen flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        <Navbar onMenuClick={toggleMobile} />
        <OfflineBanner />
        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Android Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* PWA Prompts */}
      <PwaInstallPrompt />
      <PwaUpdateNotification />

      {/* Floating AI Assistant (authenticated pages only) */}
      <FloatingAssistant />
    </div>
  );
}
