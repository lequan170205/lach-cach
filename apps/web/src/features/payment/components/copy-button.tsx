'use client';

import { useState } from 'react';

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="cursor-pointer text-sm underline underline-offset-4"
    >
      <span aria-live="polite">{copied ? 'Đã chép' : 'Chép'}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
