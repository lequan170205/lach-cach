'use client';

import { useEffect, useState } from 'react';
import type { Key, KeyboardLayout } from '@/features/model/layouts';

/** The keyboard handles this one itself and tells the computer nothing. */
const isSent = ({ label }: Pick<Key, 'label'>) => label !== 'Fn';

/** @returns the keys that have not reached the computer yet. */
export const untested = (
  { keys }: Pick<KeyboardLayout, 'keys'>,
  tested: ReadonlySet<string>,
): Key[] => keys.filter((key) => isSent(key) && !tested.has(key.code));

/** For example "left Shift", because every keyboard has two. */
export function nameOfKey({ code, label }: Pick<Key, 'code' | 'label'>) {
  if (code === 'Backspace') return code;
  const [, side] = /^(?:Shift|Control|Alt|Meta)(Left|Right)$/.exec(code) ?? [];
  if (side) return `${side.toLowerCase()} ${label === '◆' ? 'Win' : label}`;
  const [, direction] = /^Arrow(.+)$/.exec(code) ?? [];
  if (direction) return `${direction} arrow`;
  return label || code;
}

/** Finds out which keys of a new keyboard work. */
export function useKeyTest() {
  const [isOn, setIsOn] = useState(false);
  const [tested, setTested] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!isOn) return;
    let last = '';
    const listener = (event: KeyboardEvent) => {
      // F5 is one of the keys to test.
      event.preventDefault();
      // Windows only tells when PrtSc comes up again.
      setTested((before) =>
        before.has(event.code) ? before : new Set([...before, event.code]),
      );
      if (event.type !== 'keydown' || event.repeat) return;
      // Whoever has no mouse needs a way out.
      if (event.code === 'Escape' && last === 'Escape') setIsOn(false);
      last = event.code;
    };
    window.addEventListener('keydown', listener);
    window.addEventListener('keyup', listener);
    return () => {
      window.removeEventListener('keydown', listener);
      window.removeEventListener('keyup', listener);
    };
  }, [isOn]);

  return {
    isOn,
    tested,
    start: () => {
      setTested(new Set());
      setIsOn(true);
    },
    stop: () => setIsOn(false),
  };
}
