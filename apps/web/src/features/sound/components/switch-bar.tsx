'use client';

import type { Appearance, ProductSpecs } from '@shop/contracts';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { matOf } from '@/features/catalog/art/mat';
import { SwitchArt } from '@/features/catalog/art/switch-art';
import { specHeadline } from '@/features/catalog/labels';
import { KeySound, loadRecording } from '../key-sound';
import type { Recording } from '../recording';

export interface HeardSwitch {
  recording: Recording;
  name: string;
  specs: ProductSpecs;
  appearance: Appearance;
}

/** Switches to press and to hear. */
export function SwitchBar({ switches }: { switches: HeardSwitch[] }) {
  const sound = useRef<KeySound | null>(null);
  const takes = useRef(0);
  const [down, setDown] = useState<string | null>(null);

  const press = ({ recording }: HeardSwitch) => {
    if (down === recording.slug) return;
    // Browsers allow sound only after the visitor has done something.
    sound.current ??= new KeySound();
    takes.current += 1;
    sound.current.press(recording, { size: 'letter', take: takes.current });
    setDown(recording.slug);
  };
  const release = ({ recording }: HeardSwitch) => {
    if (down !== recording.slug) return;
    sound.current?.release(recording, { size: 'letter', take: takes.current });
    setDown(null);
  };

  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {switches.map((each) => {
        const { recording, name, specs, appearance } = each;
        const load = () => loadRecording(recording).catch(() => {});
        return (
          <li
            key={recording.slug}
            className="relative pb-6 text-center"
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
              <SwitchArt
                colours={appearance}
                pressed={down === recording.slug}
                className="mx-auto h-32 w-full sm:h-40"
              />
            </button>
            <Link
              href={`/products/${recording.slug}`}
              className="inline-block px-2 text-lg leading-snug font-semibold underline-offset-4 hover:underline"
            >
              {name}
            </Link>
            <p className="px-2 text-sm text-ink/80">{specHeadline(specs)}</p>
          </li>
        );
      })}
    </ul>
  );
}
