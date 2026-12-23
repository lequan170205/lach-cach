'use client';

import { LAYOUTS } from '@shop/contracts';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { BuildArt } from '@/features/catalog/art/build-art';
import { caseSize } from '@/features/catalog/art/keyboard-art';
import { keyboardLayouts } from '@/features/catalog/art/layouts';
import { matOf } from '@/features/catalog/art/mat';
import { usePressedKeys } from '@/features/catalog/components/use-pressed-keys';
import type { Build } from '../build';
import { KeySound } from '../key-sound';
import { voiceOf } from '../voice';

const largest = {
  width: Math.max(...LAYOUTS.map((layout) => caseSize(layout).width)),
  height: Math.max(...LAYOUTS.map((layout) => caseSize(layout).height)),
};

/** Types the name of the shop when the sound is switched on. */
const demo = [
  ...['KeyL', 'KeyA', 'KeyC', 'KeyH', 'Space'],
  ...['KeyC', 'KeyA', 'KeyC', 'KeyH', 'Enter'],
];
const DEMO_STEP_MS = 135;

/** Would scroll the page or open the search of the browser. */
const shortcuts = ['Space', 'Quote', 'Slash'];

/** Before there is a kit to take the colour from. */
const bareDesk = '#d3dbe6';

export function Board({
  build: { kit, switches, keycaps },
  empty,
  actions,
}: {
  build: Build;
  /** Shown on the desk while there is no kit. */
  empty: ReactNode;
  actions: ReactNode;
}) {
  const [sound, setSound] = useState<KeySound | null>(null);
  const voice = kit && switches && voiceOf(kit.specs, switches.specs);

  const { setKey, keyProps } = usePressedKeys((code, isDown) => {
    const key =
      kit &&
      keyboardLayouts[kit.specs.layout].keys.find((each) => each.code === code);
    if (!sound || !voice || !key) return;
    if (isDown) sound.press(voice, key.width);
    else sound.release(voice);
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

  return (
    <>
      <div
        className="top-0 z-20 order-1 -mx-5 px-5 py-4 transition-colors duration-500 ease-out motion-reduce:transition-none sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-2xl lg:px-8 lg:py-10 max-lg:[@media(min-height:600px)]:sticky"
        style={{ background: kit ? matOf(kit.appearance) : bareDesk }}
      >
        {/* As tall as the largest board, so that nothing below ever jumps. */}
        <div
          className="mx-auto flex max-w-xl items-center justify-center lg:max-w-none"
          style={{ aspectRatio: `${largest.width} / ${largest.height}` }}
        >
          {kit ? (
            <div
              // All boards are drawn at the same scale: a 60% really is smaller.
              style={{
                width: `${(caseSize(kit.specs.layout).width / largest.width) * 100}%`,
              }}
            >
              <BuildArt
                key={kit.specs.layout}
                layout={kit.specs.layout}
                kit={kit.appearance}
                switches={switches}
                keycaps={keycaps}
                keyProps={({ code }) => keyProps(code)}
                className="w-full touch-manipulation overflow-visible select-none"
              />
            </div>
          ) : (
            empty
          )}
        </div>
      </div>
      <div className="order-2 flex flex-wrap items-center gap-x-4 gap-y-3 pt-2 lg:pt-5">
        {voice && (
          <button
            type="button"
            aria-pressed={sound !== null}
            onClick={(event) => {
              setSound(sound ? null : new KeySound());
              // Or the space bar would press this button again. People who use
              // the keyboard to get here (detail 0) keep their place.
              if (event.detail > 0) event.currentTarget.blur();
            }}
            className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium"
          >
            {sound ? 'Turn the sound off' : 'Hear how it sounds'}
          </button>
        )}
        {actions}
        {sound && voice && (
          <p className="w-full text-sm text-muted" role="status">
            Type or tap the picture to listen. The sound is simulated from the
            specs, not recorded.
          </p>
        )}
      </div>
    </>
  );
}
