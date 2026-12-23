'use client';

import type { Layout } from '@shop/contracts';
import { useEffect, useEffectEvent, useState, type MouseEvent } from 'react';
import { keyboardLayouts } from '@/features/catalog/art/layouts';
import { usePressedKeys } from '@/features/catalog/components/use-pressed-keys';
import { KeySound, loadRecording } from './key-sound';
import { sizeOf, type Recording } from './recording';

/** Types the name of the shop when the sound is switched on. */
const demo = [
  ...['KeyL', 'KeyA', 'KeyC', 'KeyH', 'Space'],
  ...['KeyC', 'KeyA', 'KeyC', 'KeyH', 'Enter'],
];
const DEMO_STEP_MS = 135;

/** Would scroll the page or open the search of the browser. */
const shortcuts = ['Space', 'Quote', 'Slash'];

/** Keys that go down with the visitor's own, and sound once switched on. */
export function useKeySound(
  recording: Recording | null,
  layout: Layout | undefined,
) {
  const [sound, setSound] = useState<KeySound | null>(null);

  const { setKey, keyProps } = usePressedKeys((code, isDown) => {
    if (!sound || !recording || !layout) return;
    const { keys } = keyboardLayouts[layout];
    // Every key keeps its own sound, as on a real keyboard.
    const take = keys.findIndex((each) => each.code === code);
    if (take < 0) return;
    const key = { size: sizeOf(keys[take]!), take };
    if (isDown) sound.press(recording, key);
    else sound.release(recording, key);
  });

  const playKey = useEffectEvent(setKey);
  useEffect(() => {
    if (!sound) return;
    const timers = demo.flatMap((code, step) => [
      setTimeout(() => playKey(code, true), step * DEMO_STEP_MS),
      setTimeout(() => playKey(code, false), (step + 0.6) * DEMO_STEP_MS),
    ]);
    return () => {
      timers.forEach(clearTimeout);
      demo.forEach((code) => playKey(code, false));
      sound.close();
    };
  }, [sound]);

  useEffect(() => {
    if (!sound) return;
    const justType = (event: KeyboardEvent) => {
      const isTyping = event.target === document.body;
      if (isTyping && shortcuts.includes(event.code)) event.preventDefault();
    };
    window.addEventListener('keydown', justType);
    return () => window.removeEventListener('keydown', justType);
  }, [sound]);

  return {
    isOn: sound !== null && recording !== null,
    keyProps,
    /** For the button that switches the sound on and off. */
    buttonProps: {
      'aria-pressed': sound !== null,
      onPointerEnter: () => {
        if (recording) loadRecording(recording).catch(() => {});
      },
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        setSound(sound ? null : new KeySound());
        // Or the space bar would press this button again. People who use the
        // keyboard to get here (detail 0) keep their place.
        if (event.detail > 0) event.currentTarget.blur();
      },
    },
  };
}
