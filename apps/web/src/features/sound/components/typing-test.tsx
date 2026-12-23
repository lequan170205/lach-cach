'use client';

import type { Appearance } from '@shop/contracts';
import { BuildArt } from '@/features/catalog/art/build-art';
import { matOf } from '@/features/catalog/art/mat';
import { recordingOf } from '../recording';
import { useKeySound } from '../use-key-sound';
import { Heard } from './heard';

const LAYOUT = '65';
/** Plain aluminium, so that only the switches have a colour. */
const testBoard = { base: '#d5d9df', detail: '#8d95a1', accent: '#aeb5bf' };

/** A keyboard full of one switch and without keycaps, to type on. */
export function TypingTest({
  slug,
  appearance,
}: {
  slug: string;
  appearance: Appearance;
}) {
  const recording = recordingOf(slug);
  const { isOn, keyProps, buttonProps } = useKeySound(recording, LAYOUT);
  if (!recording) return null;

  return (
    <section className="mt-20 lg:mt-28">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 className="text-3xl font-extrabold tracking-tight">
          Hear it before you buy
        </h2>
        <button
          type="button"
          {...buttonProps}
          className="keycap min-h-12 cursor-pointer px-5 font-semibold"
        >
          {isOn ? 'Turn the sound off' : 'Turn the sound on'}
        </button>
      </div>
      <div
        className="mt-6 rounded-2xl px-4 py-6 sm:px-10 sm:py-10"
        style={{ background: matOf(appearance) }}
      >
        <BuildArt
          layout={LAYOUT}
          kit={testBoard}
          switches={{ id: slug, appearance }}
          keycaps={null}
          keyProps={({ code }) => keyProps(code)}
          className="mx-auto w-full max-w-4xl touch-manipulation overflow-visible select-none"
        />
      </div>
      <p className="mt-4 max-w-[75ch] text-sm text-muted" role="status">
        {isOn
          ? 'Now type on your keyboard, or tap the switches. '
          : 'Turn the sound on, then type on your keyboard or tap the switches. '}
        <Heard recording={recording} /> The case, the keycaps and the desk
        change the sound, so yours will be a little different.
      </p>
    </section>
  );
}
