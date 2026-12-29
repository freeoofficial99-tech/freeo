'use client';

import { useState } from 'react';
import { reports } from '@/lib/data';
import { REPORT_REASONS } from '@/lib/utils';
import Dialog from './Dialog';
import Field from './Field';
import { errorText, toast } from './Toaster';

interface ReportDialogProps {
  title: string;
  itemId: string;
  reportedUserId: string;
  reporterId: string;
  onClose: () => void;
}

export default function ReportDialog({ title, itemId, reportedUserId, reporterId, onClose }: ReportDialogProps) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) {
      setError('Choose a reason.');
      return;
    }
    setBusy(true);
    try {
      await reports.create(
        { item_id: itemId, reported_user_id: reportedUserId, reason, details: details.trim() || undefined },
        reporterId
      );
      onClose();
      toast('Report sent. Thank you for keeping Freeo safe.');
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="mb-1 font-medium">What went wrong?</legend>
          {REPORT_REASONS.map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name="reason"
                value={option}
                checked={reason === option}
                onChange={() => setReason(option)}
                className="size-5 accent-primary"
              />
              {option}
            </label>
          ))}
        </fieldset>
        <Field label="Details" optional>
          {(props) => (
            <textarea {...props} rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
          )}
        </Field>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? 'Sending…' : 'Send report'}
        </button>
      </form>
    </Dialog>
  );
}
