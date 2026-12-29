import { useState } from 'react';
import { Users, X } from 'lucide-react';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';

export default function GroupChatModal({ open, contacts = [], onClose, onCreate }) {
  const [groupName, setGroupName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  if (!open) return null;

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const members = contacts.filter((c) => selectedIds.includes(c.id || c.uid));
    setCreating(true);
    try {
      await onCreate({ groupName, members });
      setGroupName('');
      setSelectedIds([]);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create group.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-dark-card">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-primary" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Create Team Group
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Group Name</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. East Zone Dispatch"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">Add Team Members ({selectedIds.length} selected)</label>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-white/10">
              {contacts.length === 0 && (
                <p className="p-2 text-xs text-slate-400">No contacts available.</p>
              )}
              {contacts.map((c) => {
                const cid = c.id || c.uid;
                const checked = selectedIds.includes(cid);
                return (
                  <label
                    key={cid}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      checked ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(cid)}
                      className="rounded border-slate-300"
                    />
                    <Avatar name={c.name} size="xs" />
                    <span className="flex-1 truncate font-medium text-slate-800 dark:text-slate-100">
                      {c.name}
                    </span>
                    <span className="capitalize text-[11px] text-slate-400">{c.role}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-danger">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={creating} disabled={!groupName.trim() || selectedIds.length === 0}>
              Create Group
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
