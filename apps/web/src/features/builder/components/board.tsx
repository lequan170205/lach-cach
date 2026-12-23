'use client';

import { LAYOUTS } from '@shop/contracts';
import type { ReactNode } from 'react';
import { BuildArt } from '@/features/catalog/art/build-art';
import { caseSize } from '@/features/catalog/art/keyboard-art';
import { matOf } from '@/features/catalog/art/mat';
import { Heard } from '@/features/sound/components/heard';
import { recordingOf } from '@/features/sound/recording';
import { useKeySound } from '@/features/sound/use-key-sound';
import type { Build } from '../build';

const largest = {
  width: Math.max(...LAYOUTS.map((layout) => caseSize(layout).width)),
  height: Math.max(...LAYOUTS.map((layout) => caseSize(layout).height)),
};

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
  const recording = kit && switches && recordingOf(switches.slug);
  const { isOn, keyProps, buttonProps } = useKeySound(
    recording,
    kit?.specs.layout,
  );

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
        {recording && (
          <button
            type="button"
            {...buttonProps}
            className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium"
          >
            {isOn ? 'Turn the sound off' : 'Hear how it sounds'}
          </button>
        )}
        {actions}
        {isOn && recording && (
          <p className="w-full text-sm text-muted" role="status">
            Type or tap the picture to listen. <Heard recording={recording} />{' '}
            Your case and keycaps will change the sound a little.
          </p>
        )}
      </div>
    </>
  );
}
