'use client';

import type { Appearance, ProductSpecs } from '@shop/contracts';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { matOf } from '@/features/catalog/art/mat';
import { PictureOf } from '@/features/catalog/art/picture-of';
import { pictureOf, PRESSED_WIDTH } from '@/features/catalog/art/pictures';
import { SwitchArt } from '@/features/catalog/art/switch-art';
import { specHeadline } from '@/features/catalog/labels';
import { KeySound, loadSetup } from '../key-sound';
import type { Setup } from '../setup';
import { SoundFailed } from './sound-failed';

export interface HeardSwitch {
  slug: string;
  setup: Setup;
  name: string;
  specs: ProductSpecs;
  appearance: Appearance;
}

const keyOf = (take: number) =>
  ({ size: 'letter', take, row: 3, side: 0 }) as const;

/** Switches to press and to hear. */
export function SwitchBar({ switches }: { switches: HeardSwitch[] }) {
  const sound = useRef<KeySound | null>(null);
  const takes = useRef(0);
  const [down, setDown] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const press = ({ slug, setup }: HeardSwitch) => {
    if (down === slug) return;
    // Browsers allow sound only after the visitor has done something.
    sound.current ??= new KeySound();
    takes.current += 1;
    sound.current.press(setup, keyOf(takes.current));
    setDown(slug);
    loadSetup(setup).then(
      () => setFailed(null),
      () => setFailed(slug),
    );
  };
  const release = ({ slug, setup }: HeardSwitch) => {
    if (down !== slug) return;
    sound.current?.release(setup, keyOf(takes.current));
    setDown(null);
  };

  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {switches.map((each) => {
        const { slug, setup, name, specs, appearance } = each;
        const load = () => loadSetup(setup).catch(() => {});
        return (
          <li
            key={slug}
            className="relative overflow-hidden pb-6 text-center"
            style={{ background: matOf(appearance) }}
          >
            <button
              type="button"
              aria-label={`Hear the ${name} switch`}
              onPointerEnter={load}
              onFocus={load}
              onPointerDown={() => press(each)}
              onPointerUp={() => release(each)}
              onPointerLeave={() => release(each)}
              onPointerCancel={() => release(each)}
              onKeyDown={({ key }) => {
                if (key === ' ' || key === 'Enter') press(each);
              }}
              onKeyUp={() => release(each)}
              onBlur={() => release(each)}
              className="block w-full cursor-pointer touch-manipulation px-2 pt-8 pb-4 -outline-offset-4 select-none"
            >
              <PressedSwitch
                {...{ specs, appearance }}
                slug={slug}
                isDown={down === slug}
              />
            </button>
            <Link
              href={`/products/${slug}`}
              className="relative inline-block px-2 text-lg leading-snug font-semibold underline-offset-4 hover:underline"
            >
              {name}
            </Link>
            <p className="relative px-2 text-sm text-ink/80">
              {specHeadline(specs)}
            </p>
            {failed === slug && <SoundFailed className="relative mt-2 px-2" />}
          </li>
        );
      })}
    </ul>
  );
}

function PressedSwitch({
  slug,
  specs,
  appearance,
  isDown,
}: {
  slug: string;
  specs: ProductSpecs;
  appearance: Appearance;
  isDown: boolean;
}) {
  const size = 'mx-auto h-32 w-full sm:h-40';
  const picture = pictureOf(slug, specs, appearance);
  if (!picture) {
    return <SwitchArt colours={appearance} pressed={isDown} className={size} />;
  }
  return (
    <span className={`relative block ${size}`}>
      {/* Both are there from the start, or the first press would show nothing. */}
      {(['up', 'down'] as const).map((position) => (
        <PictureOf
          key={position}
          picture={picture}
          detail={position}
          widths={[PRESSED_WIDTH]}
          sizes="17rem"
          // Larger than its place, which only the shadow reaches out of.
          className={`pointer-events-none absolute top-1/2 left-1/2 h-[165%] max-w-none -translate-1/2 ${
            (position === 'down') === isDown ? '' : 'opacity-0'
          }`}
        />
      ))}
    </span>
  );
}
