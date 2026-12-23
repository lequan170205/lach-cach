'use client';

import { useState } from 'react';
import { control } from '@/shared/form-styles';

export function ShareButton({ href, title }: { href: string; title: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');

  const share = async () => {
    const url = new URL(href, window.location.origin).href;
    try {
      // On a phone the link goes straight into a chat.
      if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch (error) {
      const isCancelled =
        error instanceof DOMException && error.name === 'AbortError';
      if (!isCancelled) setState('manual');
    }
  };

  return (
    <div className={state === 'manual' ? 'w-full' : ''}>
      <button
        type="button"
        onClick={share}
        className="keycap min-h-12 cursor-pointer px-5 font-medium"
      >
        Share this build
      </button>
      <p className="mt-3 text-sm empty:hidden" role="status">
        {state === 'copied' && 'Link copied. Send it to a friend.'}
      </p>
      {state === 'manual' && (
        <label className="mt-3 block text-sm">
          Copy this link to share:
          <input
            readOnly
            value={new URL(href, window.location.origin).href}
            onFocus={(event) => event.target.select()}
            className={`${control} mt-1.5 w-full`}
          />
        </label>
      )}
    </div>
  );
}
