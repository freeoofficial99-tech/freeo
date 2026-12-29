'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** A modal window. The native element traps focus and closes on Escape. Render it only while open. */
export default function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector('h2')?.focus(); // Otherwise the close button gets it.
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white text-text-primary shadow-xl"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} tabIndex={-1} className="text-xl font-bold outline-none">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-background"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  title, children, confirmLabel, cancelLabel = 'Go back', danger, busy, onConfirm, onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="text-text-muted">{children}</div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <button type="button" onClick={onClose} className="btn btn-quiet flex-1">{cancelLabel}</button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`btn flex-1 ${danger ? 'btn-danger' : 'btn-primary'}`}
        >
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
