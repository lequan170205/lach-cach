'use client';

import type { ProductVariant, Stock } from '@shop/contracts';
import { useRef } from 'react';
import { ColourStrip } from '@/features/catalog/art/colour-strip';
import {
  caseMaterialLabels,
  feelLabels,
  layoutLabels,
} from '@/features/catalog/labels';
import { formatVnd } from '@/shared/format';
import {
  billOf,
  readPicks,
  settle,
  switchesNeeded,
  type Bill,
  type Build,
  type Options,
} from '../build';
import { nameOf } from '../describe';
import { factsOf } from '../kit-facts';
import { useSavedBuilds } from '../saved-builds';
import type { LinkTo } from './builder';

const rows: [label: string, value: (build: Build) => string][] = [
  ['Kit', ({ kit }) => (kit ? nameOf(kit) : 'Not chosen')],
  ['Switches', ({ switches, own }) => partText(switches, own, 'switch')],
  ['Keycaps', ({ keycaps, own }) => partText(keycaps, own, 'keycap-set')],
  [
    'Size',
    ({ kit }) =>
      kit
        ? `${layoutLabels[kit.specs.layout]}, ${switchesNeeded(kit)} keys`
        : '',
  ],
  [
    'Case',
    ({ kit }) => (kit ? caseMaterialLabels[kit.specs.caseMaterial] : ''),
  ],
  [
    'Connection',
    ({ kit }) => (kit ? (kit.specs.wireless ? 'Wireless' : 'Wired') : ''),
  ],
  [
    'Weight',
    ({ kit }) => {
      const { builtGrams, bareGrams } = factsOf(kit?.slug ?? '');
      if (builtGrams) return `${(builtGrams / 1000).toFixed(1)} kg built`;
      if (bareGrams) return `${(bareGrams / 1000).toFixed(1)} kg kit alone`;
      return 'Not published';
    },
  ],
  [
    'Feel',
    ({ switches }) =>
      switches
        ? `${feelLabels[switches.specs.feel]}, ${switches.specs.actuationGrams} g`
        : '',
  ],
  ['Built by', ({ assembly }) => (assembly ? 'Us' : 'You')],
];

const partText = (
  option: Build['switches'] | Build['keycaps'],
  own: Build['own'],
  kind: Build['own'][number],
) => (option ? nameOf(option) : own.includes(kind) ? 'Your own' : 'Not chosen');

/** The builds kept on this device, next to each other. */
export function SavedBuilds({
  options,
  services,
  stock,
  linkTo,
}: {
  options: Options;
  services: ProductVariant[];
  stock: Stock;
  linkTo: LinkTo;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { builds, remove } = useSavedBuilds();
  if (builds.length === 0) return null;

  const saved = builds.map((href) => {
    const params = new URLSearchParams(href.slice(href.indexOf('?')));
    const picks = readPicks((name) => params.get(name));
    const build = settle(options, picks, services);
    return { href, picks, build, bill: billOf(build, stock) };
  });
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 cursor-pointer underline underline-offset-4"
      >
        Saved ({builds.length})
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="saved-heading"
        // A click next to it closes it, and so does opening a build.
        onClick={({ target, currentTarget }) => {
          const isLink = target instanceof HTMLAnchorElement;
          if (isLink || target === currentTarget) close();
        }}
        className="m-auto max-h-[90dvh] w-[min(72rem,calc(100vw-1.5rem))] rounded-2xl bg-desk text-base font-normal text-ink backdrop:bg-ink/60"
      >
        <div className="p-5 sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="saved-heading"
              className="text-xl font-extrabold tracking-tight sm:text-2xl"
            >
              Compare your builds
            </h2>
            <button
              type="button"
              onClick={close}
              className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium"
            >
              Close
            </button>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left align-top">
              <thead>
                <tr className="border-b-2 border-ink align-bottom">
                  <td className="w-20 sm:w-28" />
                  {saved.map(({ href, build, bill, picks }) => (
                    <th
                      key={href}
                      scope="col"
                      className="min-w-36 py-3 sm:min-w-44 pr-4 font-normal"
                    >
                      <Heading build={build} bill={bill} />
                      <span className="mt-2 flex gap-4 text-sm font-medium">
                        <a
                          {...linkTo(picks, 'finish')}
                          className="inline-flex min-h-11 items-center underline underline-offset-4"
                        >
                          Open
                        </a>
                        <button
                          type="button"
                          onClick={() => remove(href)}
                          className="min-h-11 cursor-pointer underline underline-offset-4"
                        >
                          Remove
                        </button>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, value]) => (
                  <tr key={label} className="border-b border-line align-top">
                    <th
                      scope="row"
                      className="py-2.5 pr-3 font-normal text-muted max-sm:text-sm"
                    >
                      {label}
                    </th>
                    {saved.map(({ href, build }) => (
                      <td key={href} className="py-2.5 pr-4">
                        {value(build)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Heading({ build, bill }: { build: Build; bill: Bill | null }) {
  const colours = build.keycaps?.appearance ?? build.kit?.appearance;
  return (
    <span className="flex items-center gap-2.5">
      {colours && <ColourStrip {...colours} />}
      <span className="text-lg font-bold tabular-nums">
        {formatVnd(bill?.totalVnd ?? 0)}
      </span>
    </span>
  );
}
