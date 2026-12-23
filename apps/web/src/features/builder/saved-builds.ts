'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'saved-builds';
const MOST = 6;
const NONE: string[] = [];

let cache: { text: string | null; builds: string[] } = {
  text: null,
  builds: NONE,
};
const listeners = new Set<() => void>();

/** The links of the builds, newest first. They stay on this device. */
function read(): string[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    // The browser keeps nothing for this site.
  }
  // The same list has to be the same object, or React would never stop.
  if (text !== cache.text) cache = { text, builds: parse(text) };
  return cache.builds;
}

function parse(text: string | null): string[] {
  try {
    const value: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(value)
      ? value
          .filter((each) => typeof each === 'string')
          .filter((each) => each.startsWith('/builder?'))
          .slice(0, MOST)
      : NONE;
  } catch {
    return NONE;
  }
}

function write(builds: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(builds.slice(0, MOST)));
  } catch {
    // Full or forbidden. The link in the address bar still works.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab has changed them.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useSavedBuilds() {
  const builds = useSyncExternalStore(subscribe, read, () => NONE);
  return {
    builds,
    save: (href: string) =>
      write([href, ...read().filter((each) => each !== href)]),
    remove: (href: string) => write(read().filter((each) => each !== href)),
  };
}
