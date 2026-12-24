'use client';

import { useEffect, useEffectEvent, useState, type MouseEvent } from 'react';
import { rowOf, type KeyboardLayout } from '@/features/model/layouts';
import { usePressedKeys } from '@/features/catalog/components/use-pressed-keys';
import { KeySound, loadSetup } from './key-sound';
import { sizeOf } from './recording';
import type { Setup } from './setup';

/** Types the name of the shop when the sound is switched on or changes. */
const demo = [
  ...['KeyL', 'KeyA', 'KeyC', 'KeyH', 'Space'],
  ...['KeyC', 'KeyA', 'KeyC', 'KeyH', 'Enter'],
];
const DEMO_STEP_MS = 135;

/** Would scroll the page or open the search of the browser. */
const shortcuts = ['Space', 'Quote', 'Slash'];

/** Keys that go down with the visitor's own, and sound once switched on. */
export function useKeySound(
  setup: Setup | null,
  layout: KeyboardLayout | null,
) {
  const [sound, setSound] = useState<KeySound | null>(null);

  const { pressed, setKey, keyProps } = usePressedKeys((code, isDown) => {
    if (!sound || !setup || !layout) return;
    const { keys, width } = layout;
    // Every key keeps its own sound, as on a real keyboard.
    const take = keys.findIndex((each) => each.code === code);
    if (take < 0) return;
    const pressed = keys[take]!;
    const middle = pressed.x + pressed.width / 2;
    const key = {
      size: sizeOf(pressed),
      take,
      row: rowOf(layout, pressed.y),
      side: (middle / width) * 2 - 1,
    };
    if (isDown) sound.press(setup, key);
    else sound.release(setup, key);
  });

  const playKey = useEffectEvent(setKey);
  const load = useEffectEvent(() => loadSetup(setup!));
  const setupId = setup?.id;
  useEffect(() => {
    if (!sound || !setupId) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let isOver = false;
    const start = () => {
      if (isOver) return;
      timers = demo.flatMap((code, step) => [
        setTimeout(() => playKey(code, true), step * DEMO_STEP_MS),
        setTimeout(() => playKey(code, false), (step + 0.6) * DEMO_STEP_MS),
      ]);
    };
    // A key that waits for its files too long stays silent.
    load().then(start, start);
    return () => {
      isOver = true;
      timers.forEach(clearTimeout);
      demo.forEach((code) => playKey(code, false));
    };
  }, [sound, setupId]);
  useEffect(() => {
    if (!sound) return;
    return () => {
      sound.close();
      // Next.js keeps a page that was left, and shows it again with its state.
      // The button must not say that there is sound when it is closed.
      setSound((current) => (current === sound ? null : current));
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
    isOn: sound !== null && setup !== null,
    pressed,
    setKey,
    keyProps,
    /** For the button that switches the sound on and off. */
    buttonProps: {
      'aria-pressed': sound !== null,
      onPointerEnter: () => {
        if (setup) loadSetup(setup).catch(() => {});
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
