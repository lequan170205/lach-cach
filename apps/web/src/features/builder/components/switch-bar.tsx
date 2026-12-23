'use client';

import type { Part } from '@shop/contracts';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { matOf } from '@/features/catalog/art/mat';
import { SwitchArt } from '@/features/catalog/art/switch-art';
import { specHeadline } from '@/features/catalog/labels';
import type { SpecsOf } from '../build';
import { KeySound } from '../key-sound';
import { voiceOf } from '../voice';

/** The same board for every switch, or it would be the case one hears. */
const board: SpecsOf<'keyboard-kit'> = {
  ...{ kind: 'keyboard-kit', layout: '65', mount: 'gasket' },
  ...{ caseMaterial: 'aluminium', switchPins: 5, wireless: false },
};

export interface HeardSwitch {
  slug: string;
  name: string;
  specs: SpecsOf<'switch'>;
  appearance: Part['variants'][number]['appearance'];
}

/** Every switch in the shop, to press and to hear. */
export function SwitchBar({ switches }: { switches: HeardSwitch[] }) {
  const sound = useRef<KeySound | null>(null);
  const [down, setDown] = useState<string | null>(null);

  const press = ({ slug, specs }: HeardSwitch) => {
    if (down === slug) return;
    // Browsers allow sound only after the visitor has done something.
    sound.current ??= new KeySound();
    sound.current.press(voiceOf(board, specs), 1);
    setDown(slug);
  };
  const release = ({ slug, specs }: HeardSwitch) => {
    if (down !== slug) return;
    sound.current?.release(voiceOf(board, specs));
    setDown(null);
  };

  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
      {switches.map((each) => (
        <li
          key={each.slug}
          className="relative pb-6 text-center"
          style={{ background: matOf(each.appearance) }}
        >
          <button
            type="button"
            aria-label={`Nghe tiếng switch ${each.name}`}
            onPointerDown={() => press(each)}
            onPointerUp={() => release(each)}
            onPointerLeave={() => release(each)}
            onPointerCancel={() => release(each)}
            onKeyDown={({ key }) => {
              if (key === ' ' || key === 'Enter') press(each);
            }}
            onKeyUp={() => release(each)}
            onBlur={() => release(each)}
            className="block w-full cursor-pointer touch-manipulation px-2 pt-8 pb-4 -outline-offset-4 select-none sm:pt-12"
          >
            <SwitchArt
              colours={each.appearance}
              pressed={down === each.slug}
              className="mx-auto h-36 w-full sm:h-52"
            />
          </button>
          <Link
            href={`/san-pham/${each.slug}`}
            className="inline-block text-lg font-semibold underline-offset-4 hover:underline"
          >
            {each.name}
          </Link>
          <p className="px-2 text-sm text-ink/80">{specHeadline(each.specs)}</p>
        </li>
      ))}
    </ul>
  );
}
