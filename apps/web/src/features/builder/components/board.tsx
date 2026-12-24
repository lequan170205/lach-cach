'use client';

import { useState, type ReactNode } from 'react';
import { BuildArt } from '@/features/catalog/art/build-art';
import { caseSize } from '@/features/catalog/art/keyboard-art';
import { LiveKeyboard, tool } from '@/features/model/components/live-keyboard';
import { keyboardLayouts, layoutOf } from '@/features/model/layouts';
import { Heard } from '@/features/sound/components/heard';
import { SoundFailed } from '@/features/sound/components/sound-failed';
import { useKeySound } from '@/features/sound/use-key-sound';
import { TypeLine } from '@/features/typing/components/type-line';
import { modelOf, type Build } from '../build';
import { soundOf } from '../sound';
import { stageSize } from './studio-frame';

const largest = caseSize(keyboardLayouts['96']).width;

/** The keyboard as far as it is chosen, to turn around, open, hear and type on. */
export function Board({
  build,
  empty,
  onSound,
}: {
  build: Build;
  /** Says when the sound is switched on, and plays every change. */
  onSound: (isOn: boolean) => void;
  /** Shown on the desk while there is no kit. */
  empty: ReactNode;
}) {
  const { kit, switches, keycaps } = build;
  const setup = soundOf(build);
  const layout = kit && layoutOf(kit.slug, kit.specs.layout);
  const { isOn, hasFailed, pressed, setKey, keyProps, buttonProps } =
    useKeySound(setup, layout);
  const [isApart, setIsApart] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  if (!kit || !layout) return <div className={stageSize}>{empty}</div>;
  return (
    <>
      {isTyping && switches && (
        <div className="mb-2 lg:mb-0">
          <TypeLine setKey={setKey} autoFocus />
        </div>
      )}
      <LiveKeyboard
        build={modelOf(kit, switches, keycaps)}
        // A 60% really is smaller than the others.
        sameScale
        hasViews
        isApart={isApart}
        pressed={pressed}
        onKey={setKey}
        className={isTyping ? `${stageSize} ${lowStage}` : stageSize}
        tools={
          <>
            {(switches ?? keycaps) && (
              <button
                type="button"
                aria-pressed={isApart}
                onClick={() => setIsApart(!isApart)}
                className={tool}
              >
                Inside
              </button>
            )}
            {setup && (
              <button
                type="button"
                {...buttonProps}
                onClick={(event) => {
                  buttonProps.onClick(event);
                  onSound(!buttonProps['aria-pressed']);
                }}
                aria-label="Sound of this build"
                className={tool}
              >
                Sound
              </button>
            )}
            {switches && (
              <button
                type="button"
                aria-pressed={isTyping}
                aria-label="Type a line on it"
                onClick={() => setIsTyping(!isTyping)}
                className={tool}
              >
                Type
              </button>
            )}
          </>
        }
      >
        <div className="flex size-full items-center justify-center">
          <div
            style={{ width: `${(caseSize(layout).width / largest) * 100}%` }}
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
      {hasFailed && <SoundFailed className="mt-3 text-center" />}
      {isOn && setup && (
        <p
          className="mx-auto mt-3 max-w-[70ch] text-center text-sm text-ink/80 max-lg:hidden"
          role="status"
        >
          <Heard setup={setup} />
        </p>
      )}
    </>
  );
}

/** Leaves room for the line to type, so that the steps below stay in place. */
const lowStage =
  'max-lg:aspect-auto max-lg:h-[calc(min(100vw-2.5rem,36rem)*5/12-4.25rem)]';
