import { useState } from 'react';
import { Bot } from 'lucide-react';
import AIAssistantPanel from './AIAssistantPanel';

/**
 * Floating AI Assistant launcher mounted inside authenticated SidebarLayout.
 * Preserves conversation state while navigating across authenticated routes.
 */
export default function FloatingAssistant() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6">
      <div className={open ? 'mb-3 block' : 'hidden'}>
        <AIAssistantPanel onClose={() => setOpen(false)} />
      </div>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
        className="ml-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-primary to-secondary text-white shadow-lg transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary/50"
      >
        <Bot size={22} />
      </button>
    </div>
  );
}
