'use client';

import { useSyncExternalStore } from 'react';

function subscribe(onTick: () => void) {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}

const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** Empty in the server HTML, whose clock differs from the visitor's. */
export function Countdown({ until }: { until: string }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, () => null);
  if (now === null) return null;

  const left = Math.max(0, Math.floor(Date.parse(until) / 1000) - now);
  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, '0');
  return (
    <span className="tabular-nums">
      , {minutes}:{seconds} left
    </span>
  );
}
