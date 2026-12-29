import { useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, Check, CheckCheck } from 'lucide-react';
import Card from '../ui/Card';
import Avatar from '../ui/Avatar';
import EmptyState from '../ui/EmptyState';
import { timeAgo } from '../../utils/formatters';

/** Right pane: live message thread with typing indicator, receipts, images. */
export default function ChatThread({ active, messages, peerTyping, sending, draft, onDraftChange, onSend, onImage }) {
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, peerTyping]);

  if (!active) {
    return (
      <Card className="flex flex-1 items-center justify-center">
        <EmptyState icon={Send} title="Select a conversation" description="Pick a person on the left to start messaging." />
      </Card>
    );
  }

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/5">
        <Avatar name={active.other.name} size="sm" />
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{active.other.name}</p>
          <p className="text-xs capitalize text-slate-400">{peerTyping ? 'typing…' : active.other.role || 'member'}</p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No messages yet — say hello 👋</p>}
        {messages.map((m) => {
          const mine = m.senderId === active.meUid;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${mine ? 'bg-gradient-primary text-white' : 'bg-slate-100 dark:bg-white/10'}`}>
                {m.imageUrl && <img src={m.imageUrl} alt="attachment" className="mb-2 max-h-56 rounded-xl" />}
                {m.text && <p className="text-sm">{m.text}</p>}
                <span className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? 'text-white/70' : 'text-slate-400'}`}>
                  {timeAgo(m.createdAt)}
                  {mine && (m.readAt ? <CheckCheck size={12} /> : <Check size={12} />)}
                </span>
              </div>
            </div>
          );
        })}
        {peerTyping && <p className="text-xs italic text-slate-400">typing…</p>}
        <div ref={bottomRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 dark:border-white/5">
        <label className="cursor-pointer rounded-xl p-2 text-slate-400 hover:text-primary">
          <ImageIcon size={18} />
          <input type="file" accept="image/*" hidden onChange={onImage} />
        </label>
        <input className="input flex-1" placeholder="Type a message…" value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSend()} />
        <button onClick={onSend} disabled={sending || !draft.trim()}
          className="btn-primary h-10 w-10 !rounded-xl !p-0 disabled:opacity-40">
          <Send size={16} />
        </button>
      </div>
    </Card>
  );
}
