'use client';

import type { ReactNode } from 'react';
import { BuildArt } from '@/features/catalog/art/build-art';
import { caseSize } from '@/features/catalog/art/keyboard-art';
import { matOf } from '@/features/catalog/art/mat';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import { keyboardLayouts, layoutOf } from '@/features/model/layouts';
import { Heard } from '@/features/sound/components/heard';
import { setupOf } from '@/features/sound/setup';
import { useKeySound } from '@/features/sound/use-key-sound';
import { modelOf, type Build } from '../build';

const largest = caseSize(keyboardLayouts.tkl).width;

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
  const setup = kit && switches && setupOf(kit, switches.slug, keycaps?.specs);
  const layout = kit && layoutOf(kit.slug, kit.specs.layout);
  const { isOn, pressed, setKey, keyProps, buttonProps } = useKeySound(
    setup,
    layout,
  );

  return (
    <>
      <div
        className="top-0 z-20 order-1 -mx-5 px-5 py-4 transition-colors duration-500 ease-out motion-reduce:transition-none sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-2xl lg:px-6 lg:py-8 max-lg:[@media(min-height:600px)]:sticky"
        style={{ background: kit ? matOf(kit.appearance) : bareDesk }}
      >
        {kit && layout ? (
          <LiveKeyboard
            build={modelOf(kit, switches, keycaps)}
            // A 60% really is smaller than the others.
            sameScale
            hasViews
            pressed={pressed}
            onKey={setKey}
            className={boardSize}
          >
            <div className="flex size-full items-center justify-center">
              <div
                style={{
                  width: `${(caseSize(layout).width / largest) * 100}%`,
                }}
              >
                <BuildArt
                  key={kit.slug}
                  layout={layout}
                  kit={kit.appearance}
                  switches={switches}
                  keycaps={keycaps}
                  keyProps={({ code }) => keyProps(code)}
                  className="w-full touch-manipulation overflow-visible select-none"
                />
              </div>
            </div>
          </LiveKeyboard>
        ) : (
          <div className={boardSize}>{empty}</div>
        )}
      </div>
      <div className="order-2 grid grid-cols-2 items-center gap-x-2 gap-y-3 pt-2 sm:flex sm:flex-wrap sm:gap-x-4 lg:pt-5">
        {setup && (
          <button
            type="button"
            {...buttonProps}
            className="keycap min-h-11 cursor-pointer px-2 text-sm font-medium whitespace-nowrap sm:px-4"
          >
            {isOn ? 'Turn the sound off' : 'Hear how it sounds'}
          </button>
        )}
        {actions}
        {isOn && setup && (
          <p className="col-span-2 w-full text-sm text-muted" role="status">
            Type or tap the picture to listen, and change a part to hear the
            difference. <Heard setup={setup} />
          </p>
        )}
      </div>
    </>
  );
}

/** The same for every kit, so that nothing below ever jumps. */
const boardSize = 'mx-auto aspect-[12/5] max-w-xl lg:max-w-none';
