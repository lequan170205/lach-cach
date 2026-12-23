import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * False on the server and until React has taken over the page. Whatever cannot
 * work without JavaScript should not take input before that.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
