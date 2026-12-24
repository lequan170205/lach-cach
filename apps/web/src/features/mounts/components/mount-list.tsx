'use client';

import { MOUNTS, type Mount } from '@shop/contracts';
import type { ReactNode } from 'react';
import { mountLabels } from '@/features/catalog/labels';
import { SoundFailed } from '@/features/sound/components/sound-failed';
import { setupOf } from '@/features/sound/setup';
import { stock } from '@/features/sound/tuning';
import { useListen } from '@/features/sound/use-listen';
import { aboutMounts, firmMounts } from '../mounts';
import { MountDrawing } from './mount-drawing';

/** The same keyboard every time, so that nothing but the mount is different. */
const soundOf = (mount: Mount) =>
  setupOf({
    kit: {
      slug: '',
      specs: {
        ...{ kind: 'keyboard-kit', layout: '75', mount: 'gasket' },
        ...{ caseMaterial: 'aluminium', plate: 'aluminium' },
        ...{ switchPins: 5, wireless: false },
      },
    },
    switches: {
      slug: 'gateron-pro-black',
      specs: {
        ...{ kind: 'switch', feel: 'linear', pins: 3, silent: false },
        ...{ actuationGrams: 60, travelMm: 4 },
      },
    },
    tuning: { ...stock, mount },
  });

const families = [
  {
    title: 'Held by metal',
    about:
      'The plate cannot move, so a key ends firmly and more of its sound goes into the case.',
    mounts: MOUNTS.filter((mount) => firmMounts.includes(mount)),
  },
  {
    title: 'Held by something soft',
    about:
      'Silicone, foam or a spring gives a little under each key and keeps the ringing out of the case.',
    mounts: MOUNTS.filter((mount) => !firmMounts.includes(mount)),
  },
];

/** All of them, to look at and to compare by ear. */
export function MountList({ kits }: { kits: Record<Mount, ReactNode> }) {
  const listen = useListen();
  return families.map(({ title, about, mounts }) => (
    <section key={title} className="mt-16 lg:mt-24">
      <h2 className="text-3xl font-extrabold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-[60ch] text-lg">{about}</p>
      <ul className="mt-8 grid gap-x-12 gap-y-14 lg:grid-cols-2 lg:gap-y-16">
        {mounts.map((mount) => {
          const { how, feel, sound, mind } = aboutMounts[mount];
          const isPlaying = listen.playing === mount;
          return (
            <li key={mount} id={mount} className="scroll-mt-6">
              <div className="rounded-2xl bg-tile px-5 py-6 sm:px-10">
                <MountDrawing
                  mount={mount}
                  isTyping={isPlaying}
                  className="mx-auto w-full max-w-lg"
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <h3 className="text-2xl font-bold">{mountLabels[mount]}</h3>
                <button
                  type="button"
                  aria-label={`Listen to the ${mountLabels[mount]}`}
                  aria-pressed={isPlaying}
                  onClick={() => listen.play(soundOf(mount), mount)}
                  className="keycap min-h-11 shrink-0 cursor-pointer px-4 font-semibold"
                >
                  Listen
                </button>
              </div>
              {listen.failed === mount && <SoundFailed className="mt-2" />}
              <p className="mt-2 max-w-[60ch]">{how}</p>
              <dl className="mt-4 border-t border-line">
                {[
                  ['Feel', feel],
                  ['Sound', sound],
                  ['Good to know', mind],
                  ['In our shop', kits[mount]],
                ].map(([label, text]) => (
                  <div
                    key={String(label)}
                    className="grid gap-x-4 border-b border-line py-2.5 sm:grid-cols-[7.5rem_1fr]"
                  >
                    <dt className="text-muted">{label}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
