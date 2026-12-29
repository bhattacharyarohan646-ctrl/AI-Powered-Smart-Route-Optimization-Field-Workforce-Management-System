import Card from '../ui/Card';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';

/** Left pane: existing conversations + directory to start new threads. */
export default function ConversationList({ conversations, contacts, uid, activeId, onOpen, search, setSearch }) {
  const otherOf = (conv) => {
    const otherUid = conv.participants?.find((p) => p !== uid);
    return { uid: otherUid, name: conv.profiles?.[otherUid]?.name || otherUid || 'Conversation' };
  };
  const filtered = contacts.filter((c) => (c.name || '').toLowerCase().includes((search || '').toLowerCase()));

  return (
    <Card className="flex flex-col overflow-hidden p-4">
      <h3 className="mb-3 font-display font-semibold text-slate-900 dark:text-white">Conversations</h3>
      <input className="input" placeholder="Find people…" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
        {!uid && <p className="p-3 text-sm text-slate-400">Sign in to chat.</p>}
        {conversations.map((conv) => {
          const other = otherOf(conv);
          const unread = Number(conv.unread?.[uid] || 0);
          return (
            <button key={conv.id} onClick={() => onOpen({ type: 'conversation', conv })}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-white/5 ${activeId === conv.id ? 'bg-primary/5' : ''}`}>
              <Avatar name={other.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-white">{other.name}</p>
                <p className="truncate text-xs text-slate-400">{conv.lastMessage || 'No messages yet'}</p>
              </div>
              {unread > 0 && <Badge color="danger">{unread}</Badge>}
            </button>
          );
        })}
        {filtered.length > 0 && (
          <>
            <p className="px-2 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Start new</p>
            {filtered.slice(0, 30).map((c) => (
              <button key={c.id} onClick={() => onOpen({ type: 'contact', contact: c })}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 dark:hover:bg-white/5">
                <Avatar name={c.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-700 dark:text-slate-200">{c.name}</p>
                  <p className="text-[11px] capitalize text-slate-400">{c.role}</p>
                </div>
              </button>
            ))}
          </>
        )}
      </div>
    </Card>
  );
}
