'use client';

import { useEffect, useRef, useState } from 'react';
import { KeySound, loadSetup } from './key-sound';
import type { Setup } from './setup';

/** A short burst of typing: when each key goes down, in milliseconds. */
const burst = [0, 130, 245, 390, 500, 660, 790];
const HOLD_MS = 75;

/** Plays a few keys of any combination, without choosing it. */
export function useListen() {
  const sound = useRef<KeySound | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPlaying(null);
  };
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      sound.current?.close();
    },
    [],
  );

  const play = (setup: Setup) => {
    stop();
    // Browsers allow sound only after the visitor has done something.
    const player = (sound.current ??= new KeySound());
    setPlaying(setup.id);
    loadSetup(setup).then(
      () => {
        timers.current = burst.flatMap((start, i) => {
          const isLast = i === burst.length - 1;
          const key = {
            size: isLast ? ('space' as const) : ('letter' as const),
            take: i,
            side: (i % 3) - 1,
          };
          return [
            setTimeout(() => player.press(setup, key), start),
            setTimeout(() => player.release(setup, key), start + HOLD_MS),
          ];
        });
        timers.current.push(setTimeout(stop, burst.at(-1)! + 350));
      },
      () => stop(),
    );
  };

  return { playing, play, stop };
}
