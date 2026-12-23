'use client';

import type { Part, Stock } from '@shop/contracts';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { ColourStrip } from '@/features/catalog/art/colour-strip';
import { formatCount, formatVnd } from '@/shared/format';
import {
  billOf,
  builderHref,
  missingFrom,
  readPicks,
  settle,
  surprise,
  toOptions,
  type Picks,
} from '../build';
import { featuredBuilds, type FeaturedBuild } from '../featured';
import { BillCard } from './bill-card';
import { Board } from './board';
import { PartPicker, sections } from './part-picker';

/** Keeps nothing of its own: the address of the page is the whole state. */
export function Builder({ parts, stock }: { parts: Part[]; stock: Stock }) {
  const params = useSearchParams();
  const picks = readPicks((name) => params.get(name));
  const options = toOptions(parts);
  const build = settle(options, picks);
  const bill = billOf(build, stock);
  const { kit } = build;
  const [firstMissing] = missingFrom(build);
  const next = firstMissing && sections[firstMissing];

  // Replaces the address, so Back leaves the page instead of undoing one
  // colour after the other.
  const pick = (picked: Picks) =>
    window.history.replaceState(null, '', builderHref(picked));

  const helpMe = (label: string) => (
    <button
      type="button"
      onClick={() => {
        const picked = surprise(options, stock);
        if (picked) pick(picked);
      }}
      className="keycap min-h-11 cursor-pointer px-2 text-sm font-medium whitespace-nowrap sm:px-4"
    >
      {label}
    </button>
  );

  return (
    <>
      {build.gone > 0 && (
        <p role="status" className="mt-6 rounded-xl bg-tile p-4">
          {formatCount(build.gone, 'part')} in this link{' '}
          {build.gone === 1 ? 'is' : 'are'} no longer on sale. Pick something
          else instead.
        </p>
      )}
      {/* On a phone everything is one column and the board stays on top. */}
      <div className="mt-4 flex flex-col gap-y-4 lg:mt-8 lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-x-12">
        <div className="contents lg:sticky lg:top-3 lg:block">
          <Board
            build={build}
            empty={<EmptyDesk action={helpMe('Pick a build for me')} />}
            actions={
              kit ? (
                helpMe('Pick another build')
              ) : (
                <ReadyMade
                  builds={featuredBuilds(parts, stock)}
                  onPick={pick}
                />
              )
            }
          />
          <BillCard build={build} bill={bill} />
        </div>
        <div className="order-3 grid gap-14 pt-4 lg:pt-0">
          <PartPicker
            kind="keyboard-kit"
            options={options['keyboard-kit']}
            chosen={kit}
            {...{ kit, picks, stock, onPick: pick }}
          />
          <PartPicker
            kind="switch"
            options={options.switch}
            chosen={build.switches}
            {...{ kit, picks, stock, onPick: pick }}
          />
          <PartPicker
            kind="keycap-set"
            options={options['keycap-set']}
            chosen={build.keycaps}
            {...{ kit, picks, stock, onPick: pick }}
          />
          {/* Sticks to the bottom until the bill itself comes into view, then
              slides under the board. */}
          {bill && (
            <div className="sticky bottom-3 z-10 flex items-center justify-between gap-4 rounded-xl bg-ink py-2.5 pr-2.5 pl-4 text-tile shadow-lg lg:hidden">
              <p className="font-semibold tabular-nums">
                {formatVnd(bill.totalVnd)}
              </p>
              <a
                href={next ? `#${next.id}` : '#your-build'}
                className="flex min-h-11 items-center rounded-lg bg-tile px-4 text-sm font-semibold text-ink"
              >
                {next ? `Choose ${next.wanted}` : 'See the build'}
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function EmptyDesk({ action }: { action: ReactNode }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-4 text-center">
      <p className="text-xl font-bold sm:text-2xl">Choose a kit to start</p>
      {action}
    </div>
  );
}

/** Whole keyboards to start from, for whoever does not know where to begin. */
function ReadyMade({
  builds,
  onPick,
}: {
  builds: FeaturedBuild[];
  onPick: (picks: Picks) => void;
}) {
  if (builds.length === 0) return null;
  return (
    <div className="col-span-2">
      <p id="ready-made" className="font-medium">
        Or start from one of our builds
      </p>
      <ul
        aria-labelledby="ready-made"
        className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {builds.map(({ name, picks, keyboard }) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => onPick(picks)}
              className="keycap flex min-h-11 w-full cursor-pointer items-center gap-2 px-2 text-sm font-medium sm:gap-2.5 sm:px-3"
            >
              <ColourStrip {...keyboard.keycaps.appearance} />
              <span className="text-left leading-tight text-balance">
                {name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
