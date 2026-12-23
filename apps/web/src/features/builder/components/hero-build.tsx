'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ColourStrip } from '@/features/catalog/art/colour-strip';
import { TypingKeyboard } from '@/features/catalog/components/typing-keyboard';
import { formatVnd } from '@/shared/format';
import type { FeaturedBuild } from '../featured';
import { sections } from './part-picker';

/** A real keyboard on its mat. Another one changes the colour of everything. */
export function HeroBuild({
  builds,
  children,
}: {
  builds: FeaturedBuild[];
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const shown = builds[index]!;

  return (
    <HeroMat colour={shown.mat}>
      {children}
      <div className="mt-8 grid gap-x-8 gap-y-6 lg:mt-10 lg:grid-cols-[1fr_11rem]">
        <TypingKeyboard
          layout={shown.layout}
          kit={shown.kit}
          keycaps={shown.keycaps}
        />
        <div className="max-lg:order-last lg:self-end">
          <p id="other-builds" className="text-sm font-medium">
            Change the colours
          </p>
          <ul
            aria-labelledby="other-builds"
            className="mt-2.5 flex flex-wrap gap-2 lg:grid"
          >
            {builds.map((build, each) => (
              <li key={build.name}>
                <button
                  type="button"
                  aria-pressed={each === index}
                  onClick={() => setIndex(each)}
                  className="keycap flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-2.5 text-sm font-medium"
                >
                  <ColourStrip {...build.keycaps} />
                  {build.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 lg:col-span-2">
          <dl className="grid grow gap-x-10 gap-y-1.5 sm:grid-cols-3 sm:gap-y-0 lg:max-w-3xl">
            {shown.parts.map(({ kind, name, totalVnd }) => (
              <div
                key={kind}
                className="flex justify-between gap-x-4 sm:block sm:border-t-2 sm:border-ink sm:pt-2.5"
              >
                <dt className="sr-only">{sections[kind].heading}</dt>
                <dd className="font-semibold">{name}</dd>
                <dd className="text-ink/80 tabular-nums">
                  {formatVnd(totalVnd)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:w-auto">
            <p
              className="text-3xl font-extrabold tracking-tight tabular-nums"
              aria-live="polite"
            >
              <span className="sr-only">Whole build: </span>
              {formatVnd(shown.totalVnd)}
            </p>
            <Link
              href={shown.href}
              className="keycap keycap-primary flex min-h-13 items-center px-6 text-lg font-semibold"
            >
              Open this build
            </Link>
          </div>
        </div>
      </div>
    </HeroMat>
  );
}

export function HeroMat({
  colour,
  children,
}: {
  colour: string;
  children: ReactNode;
}) {
  return (
    <section
      className="bleed pt-9 pb-10 transition-colors duration-500 ease-out motion-reduce:transition-none sm:pt-12 lg:pb-12"
      style={{ background: colour }}
    >
      {children}
    </section>
  );
}
