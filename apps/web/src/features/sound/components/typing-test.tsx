'use client';

import type { Appearance, ProductSpecs } from '@shop/contracts';
import { useState } from 'react';
import { BuildArt } from '@/features/catalog/art/build-art';
import { layoutOf } from '@/features/model/layouts';
import { matOf } from '@/features/catalog/art/mat';
import { typingView } from '@/features/model/camera';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import { setupOf } from '../setup';
import { useKeySound } from '../use-key-sound';
import { Heard } from './heard';

interface Look {
  slug: string;
  name: string;
  appearance: Appearance;
}

export interface Pair {
  kit: Look & { specs: Extract<ProductSpecs, { kind: 'keyboard-kit' }> };
  switches: Look;
}

/** A kit with switches in it and without keycaps, to type on. */
export function TypingTest({
  pairs,
  choice,
}: {
  pairs: [Pair, ...Pair[]];
  /** Which part of the pair the visitor can change. */
  choice: { part: keyof Pair; label: string };
}) {
  const [index, setIndex] = useState(0);
  const { kit, switches } = pairs[index]!;
  const layout = layoutOf(kit.slug, kit.specs.layout);
  const setup = setupOf(kit, switches.slug);
  const { isOn, pressed, setKey, keyProps, buttonProps } = useKeySound(
    setup,
    layout,
  );
  if (!setup) return null;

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
      <fieldset className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <legend className="float-left text-sm font-medium">
          {choice.label}
        </legend>
        <div className="flex flex-wrap gap-2.5">
          {pairs.map(({ [choice.part]: { slug, name } }, each) => (
            <button
              key={slug}
              type="button"
              aria-pressed={each === index}
              onClick={(event) => {
                setIndex(each);
                // Or the space bar would press this button again.
                if (event.detail > 0) event.currentTarget.blur();
              }}
              className="keycap min-h-11 cursor-pointer px-3.5 text-sm font-medium"
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <div
        className="mt-6 rounded-2xl px-4 py-6 sm:px-10 sm:py-10"
        style={{
          background: matOf(pairs[0][otherPart(choice.part)].appearance),
        }}
      >
        <LiveKeyboard
          build={{ kit, switches }}
          view={typingView}
          pressed={pressed}
          onKey={setKey}
          className="mx-auto aspect-[2/1] max-w-4xl"
        >
          <BuildArt
            key={kit.slug}
            layout={layout}
            kit={kit.appearance}
            switches={{ id: switches.slug, appearance: switches.appearance }}
            keycaps={null}
            keyProps={({ code }) => keyProps(code)}
            className="mx-auto h-full max-w-full touch-manipulation overflow-visible select-none"
          />
        </LiveKeyboard>
      </div>
      <p className="mt-4 max-w-[75ch] text-sm text-muted" role="status">
        {isOn
          ? 'Now type on your keyboard, or tap the switches. '
          : 'Turn the sound on, then type on your keyboard or tap the switches. '}
        <Heard setup={setup} /> The recordings are with PBT keycaps, and the
        desk changes the sound too, so yours will be a little different.
      </p>
    </section>
  );
}

const otherPart = (part: keyof Pair) => (part === 'kit' ? 'switches' : 'kit');
