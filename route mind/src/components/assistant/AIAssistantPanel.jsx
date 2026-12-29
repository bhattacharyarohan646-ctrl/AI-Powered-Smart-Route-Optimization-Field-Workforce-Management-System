import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Trash2, X, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSuggestionsForRole } from './suggestions';
import { sendChatMessage, confirmProposal, cancelProposal } from './chatApi';
import ToolResultCards from './ToolResultCards';
import ConfirmationCard from './ConfirmationCard';

export default function AIAssistantPanel({ onClose }) {
  const { user, role } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const suggestions = getSuggestionsForRole(role || user?.role);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (textOverride) => {
    const text = String(textOverride ?? input).trim();
    if (!text || sending) return;

    setError('');
    setSending(true);
    if (!textOverride) setInput('');

    const userMsg = { id: `u_${Date.now()}`, role: 'user', content: text };
    const nextHistory = [...messages, userMsg]
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);

    try {
      const data = await sendChatMessage({
        message: text,
        history: nextHistory.slice(0, -1),
        user,
      });

      const assistantMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'Done.',
        toolResults: data.toolResults || [],
        pendingConfirmations: data.pendingConfirmations || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err.message || 'Failed to reach AI Assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[520px] max-h-[80vh] w-[92vw] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/70 bg-gradient-to-r from-primary to-secondary px-4 py-3 text-white dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Bot size={18} />
          </div>
          <div>
            <h3 className="text-sm font-semibold leading-tight">RouteMind AI Assistant</h3>
            <p className="text-[11px] text-white/80">
              {sending ? 'Thinking & calling tools...' : `Online · ${role || 'user'} mode`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => { setMessages([]); setError(''); }}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
            title="Clear conversation"
            aria-label="Clear conversation"
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
            title="Close assistant"
            aria-label="Close assistant"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
              <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-white">
                <Sparkles size={14} className="text-primary" />
                Suggested Actions ({role || 'customer'})
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Ask me about deliveries, routes, algorithm benchmarks, ETAs, or simulations.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-[11px] font-medium text-slate-700 transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>

            {m.role === 'assistant' && (
              <div className="w-full max-w-[95%]">
                <ToolResultCards toolResults={m.toolResults} />
                {(m.pendingConfirmations || []).map((prop) => (
                  <ConfirmationCard
                    key={prop.proposalId}
                    proposal={prop}
                    onConfirm={(token) => confirmProposal({ confirmationToken: token, user })}
                    onCancel={(token) => cancelProposal({ confirmationToken: token, user })}
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            <span>Assistant is processing...</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-danger/10 p-2.5 text-xs text-danger">
            <AlertCircle size={14} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        className="flex items-center gap-2 border-t border-slate-200/70 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask RouteMind AI..."
          maxLength={2000}
          disabled={sending}
          aria-label="AI Assistant message input"
          className="input flex-1 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
