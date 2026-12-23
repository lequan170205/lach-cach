'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const INTERVAL_MS = 3000;

/**
 * Asks the server for the current state of the page until it is unmounted. The
 * payment is confirmed by the bank, not by anything that happens in this tab.
 */
export function RefreshWhileWaiting() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    const timer = setInterval(refresh, INTERVAL_MS);
    // Buyers come straight back from their banking app and want to see it.
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);

  return null;
}
