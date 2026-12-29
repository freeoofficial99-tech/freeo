'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

type Message = { text: string; tone: 'success' | 'error' };
const EVENT = 'freeo:toast';

/** Shows a short message at the bottom of the screen. */
export function toast(text: string, tone: Message['tone'] = 'success') {
  window.dispatchEvent(new CustomEvent<Message>(EVENT, { detail: { text, tone } }));
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function Toaster() {
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (event: Event) => {
      clearTimeout(timer);
      setMessage((event as CustomEvent<Message>).detail);
      timer = setTimeout(() => setMessage(null), 6000);
    };
    window.addEventListener(EVENT, show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENT, show);
    };
  }, []);

  const Icon = message?.tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-center">
      {message && (
        <p
          className={`flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-white shadow-lg ${
            message.tone === 'error' ? 'bg-danger' : 'bg-text-primary'
          }`}
        >
          <Icon className="size-5 shrink-0" aria-hidden />
          {message.text}
        </p>
      )}
    </div>
  );
}
