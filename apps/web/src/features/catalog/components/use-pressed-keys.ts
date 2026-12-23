'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';

/** Which keys are down, on the visitor's own keyboard or on the drawing. */
export function usePressedKeys(
  onChange?: (code: string, isDown: boolean) => void,
) {
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  // Keys can go down and up faster than React renders.
  const latest = useRef(pressed);

  const setKey = (code: string, isDown: boolean) => {
    // Also filters out the repeats of a key that is held down.
    if (latest.current.has(code) === isDown) return;
    const next = new Set(latest.current);
    if (isDown) next.add(code);
    else next.delete(code);
    latest.current = next;
    setPressed(next);
    onChange?.(code, isDown);
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const isDown = event.type === 'keydown';
    // Whoever writes in the search box is not trying out the keyboard.
    const { target } = event;
    const isWriting =
      target instanceof HTMLInputElement && target.type !== 'checkbox';
    if (isDown && isWriting) return;
    setKey(event.code, isDown);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    // A key released in another window never sends its keyup here.
    const releaseAll = () => {
      latest.current = new Set();
      setPressed(latest.current);
    };

    window.addEventListener('keydown', listener);
    window.addEventListener('keyup', listener);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('keydown', listener);
      window.removeEventListener('keyup', listener);
      window.removeEventListener('blur', releaseAll);
    };
  }, []);

  return {
    pressed,
    setKey,
    /** For the drawing of one key. */
    keyProps: (code: string) => ({
      'data-pressed': pressed.has(code),
      onPointerDown: () => setKey(code, true),
      onPointerUp: () => setKey(code, false),
      onPointerLeave: () => setKey(code, false),
    }),
  };
}
