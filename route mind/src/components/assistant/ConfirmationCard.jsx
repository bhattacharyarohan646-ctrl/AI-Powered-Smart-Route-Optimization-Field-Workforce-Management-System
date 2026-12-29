import { useState } from 'react';
import { ShieldCheck, Check, X } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

export default function ConfirmationCard({ proposal, onConfirm, onCancel }) {
  const [status, setStatus] = useState('pending'); // 'pending' | 'loading' | 'confirmed' | 'cancelled' | 'error'
  const [feedback, setFeedback] = useState('');

  const handleConfirm = async () => {
    if (status !== 'pending') return;
    setStatus('loading');
    try {
      const res = await onConfirm(proposal.confirmationToken);
      setStatus('confirmed');
      setFeedback(`Action completed (${res.toolName}).`);
    } catch (err) {
      setStatus('error');
      setFeedback(err.message || 'Action failed.');
    }
  };

  const handleCancel = async () => {
    if (status !== 'pending') return;
    setStatus('loading');
    try {
      await onCancel(proposal.confirmationToken);
      setStatus('cancelled');
      setFeedback('Action cancelled.');
    } catch (err) {
      setStatus('error');
      setFeedback(err.message || 'Could not cancel action.');
    }
  };

  return (
    <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
          <ShieldCheck size={15} />
          Confirmation Required
        </span>
        <Badge
          variant={
            status === 'confirmed'
              ? 'success'
              : status === 'cancelled'
              ? 'warning'
              : status === 'error'
              ? 'danger'
              : 'info'
          }
        >
          {status}
        </Badge>
      </div>

      <p className="font-medium text-slate-800 dark:text-slate-100">{proposal.summary}</p>
      <p className="font-mono text-[11px] text-slate-500">
        {proposal.toolName}({JSON.stringify(proposal.args)})
      </p>

      {status === 'pending' || status === 'loading' ? (
        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            variant="primary"
            icon={Check}
            loading={status === 'loading'}
            onClick={handleConfirm}
          >
            Confirm
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={X}
            disabled={status === 'loading'}
            onClick={handleCancel}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <p className={`text-[11px] font-medium ${status === 'error' ? 'text-danger' : 'text-slate-600 dark:text-slate-300'}`}>
          {feedback}
        </p>
      )}
    </div>
  );
}
