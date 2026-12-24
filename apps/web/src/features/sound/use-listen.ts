'use client';

import { useEffect, useRef, useState } from 'react';
import { KeySound, loadSetup } from './key-sound';
import type { Setup } from './setup';

/** A short burst of typing: when each key goes down, in milliseconds. */
const burst = [0, 130, 245, 390, 500, 660, 790];
const HOLD_MS = 75;
/** Over the rows with letters, which differ in height on most keycap sets. */
const rows = [3, 2, 3, 4, 2, 3];

/** Plays a few keys of any combination, without choosing it. */
export function useListen() {
  const sound = useRef<KeySound | null>(null);
  /** The last click. Files of an earlier one may still be on their way. */
  const latest = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const stop = () => {
    latest.current += 1;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPlaying(null);
  };
  useEffect(
    () => () => {
      latest.current += 1;
      timers.current.forEach(clearTimeout);
      sound.current?.close();
      // The page comes back as it was, but closed sound stays closed.
      sound.current = null;
      setPlaying(null);
    },
    [],
  );

  /** @param name of what was clicked: two parts can sound the same. */
  const play = (setup: Setup, name: string) => {
    stop();
    // Browsers allow sound only after the visitor has done something.
    const player = (sound.current ??= new KeySound());
    setPlaying(name);
    setFailed(null);
    const click = latest.current;
    loadSetup(setup).then(
      () => {
        if (click !== latest.current) return;
        timers.current = burst.flatMap((start, i) => {
          const isLast = i === burst.length - 1;
          const key = {
            size: isLast ? ('space' as const) : ('letter' as const),
            take: i,
            row: isLast ? 5 : rows[i]!,
            side: (i % 3) - 1,
          };
          return [
            setTimeout(() => player.press(setup, key), start),
            setTimeout(() => player.release(setup, key), start + HOLD_MS),
          ];
        });
        timers.current.push(setTimeout(stop, burst.at(-1)! + 350));
      },
      () => {
        if (click !== latest.current) return;
        stop();
        setFailed(name);
      },
    );
  };

  return {
    playing,
    /** Whose files could not be loaded. */
    failed,
    play,
    stop,
  };
}
