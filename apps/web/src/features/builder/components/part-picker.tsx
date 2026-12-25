'use client';

import type { PartKind, Stock } from '@shop/contracts';
import { useState } from 'react';
import { ProductTile } from '@/features/catalog/art/product-art';
import {
  layoutLabels,
  mountLabels,
  specHeadline,
} from '@/features/catalog/labels';
import { shapeOf } from '@/features/model/kits';
import { SoundFailed } from '@/features/sound/components/sound-failed';
import { useListen } from '@/features/sound/use-listen';
import { formatVnd } from '@/shared/format';
import {
  misfitOf,
  OWN,
  purchaseOf,
  slots,
  switchesNeeded,
  type AnyOption,
  type Build,
  type Misfit,
  type Option,
  type Picks,
  type Step,
} from '../build';
import { misfitText, nameOf } from '../describe';
import { filters, narrow } from '../filters';
import { soundWith } from '../sound';
import type { LinkTo } from './builder';

export const sections = {
  'keyboard-kit': {
    ...{ heading: 'Kit', wanted: 'a kit', other: 'another kit' },
    step: 'kit',
  },
  switch: {
    ...{ heading: 'Switches', wanted: 'switches', other: 'other switches' },
    step: 'switches',
  },
  'keycap-set': {
    ...{ heading: 'Keycaps', wanted: 'keycaps', other: 'other keycaps' },
    step: 'keycaps',
  },
} as const satisfies Record<
  PartKind,
  { heading: string; wanted: string; other: string; step: Step }
>;

export function PartPicker({
  kind,
  options,
  build,
  picks,
  stock,
  linkTo,
}: {
  kind: PartKind;
  options: AnyOption[];
  build: Build;
  picks: Picks;
  stock: Stock;
  linkTo: LinkTo;
}) {
  const { kit } = build;
  const { heading, step } = sections[kind];
  const chosen = build[slots.find(([each]) => each === kind)![1]];
  const [chosenFilters, setChosenFilters] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [isCheapestFirst, setIsCheapestFirst] = useState(false);
  const listen = useListen();

  const products = [
    ...Map.groupBy(narrow(options, kind, chosenFilters), ({ slug }) => slug)
      .values()
      .map((variants) => ({ variants, misfit: misfitWith(kit, variants[0]!) })),
  ];
  // What fits comes first, or a phone would show nothing but locked parts.
  products.sort(
    (a, b) =>
      Number(a.misfit !== null) - Number(b.misfit !== null) ||
      (isCheapestFirst
        ? offerOf(a.variants[0]!, kit, stock).priceVnd -
          offerOf(b.variants[0]!, kit, stock).priceVnd
        : 0),
  );

  const toggle = (id: string) => {
    const next = new Set(chosenFilters);
    if (!next.delete(id)) next.add(id);
    setChosenFilters(next);
  };

  return (
    <section aria-labelledby="picker">
      <div className="flex items-center justify-between gap-4">
        <h2 id="picker" className="text-xl font-bold">
          {heading}
        </h2>
        <button
          type="button"
          aria-pressed={isCheapestFirst}
          onClick={() => setIsCheapestFirst(!isCheapestFirst)}
          className={`${filterStyle} text-sm`}
        >
          Cheapest first
        </button>
      </div>
      <p className="text-sm text-muted">{ruleFor(kind, kit)}</p>
      <div
        role="group"
        aria-label={`Filter ${heading.toLowerCase()}`}
        className="-mx-5 mt-1.5 flex gap-x-4 overflow-x-auto px-5 text-sm whitespace-nowrap [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {filters[kind].map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={chosenFilters.has(id)}
            onClick={() => toggle(id)}
            className={filterStyle}
          >
            {label}
          </button>
        ))}
      </div>
      {products.length === 0 && (
        <p className="mt-6">
          Nothing matches all of this.{' '}
          <button
            type="button"
            onClick={() => setChosenFilters(new Set())}
            className="cursor-pointer font-medium underline underline-offset-4"
          >
            Clear the filters
          </button>
        </p>
      )}
      <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
        {products.map(({ variants, misfit }) => (
          <Product
            key={variants[0]!.slug}
            {...{ variants, misfit, build, chosen, stock, listen }}
            linkTo={(option) => linkTo({ ...picks, [kind]: option.id }, step)}
          />
        ))}
      </ul>
      {kind !== 'keyboard-kit' && (
        <p className="mt-6 border-t border-line pt-4">
          {build.own.includes(kind) ? (
            <>
              You use your own {heading.toLowerCase()}. Pick one above to buy a
              set instead.
            </>
          ) : (
            <a
              {...linkTo({ ...picks, [kind]: OWN }, step)}
              className="font-medium underline underline-offset-4"
            >
              I already have {heading.toLowerCase()}
            </a>
          )}
        </p>
      )}
    </section>
  );
}

const filterStyle =
  'inline-flex min-h-11 cursor-pointer items-center text-muted decoration-2 underline-offset-4 hover:underline aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline';

function Product({
  variants,
  misfit,
  build,
  chosen,
  stock,
  listen,
  linkTo,
}: {
  variants: AnyOption[];
  misfit: Misfit | null;
  build: Build;
  chosen: AnyOption | null;
  stock: Stock;
  listen: ReturnType<typeof useListen>;
  linkTo: (option: AnyOption) => ReturnType<LinkTo>;
}) {
  const { kit } = build;
  const picked = variants.find(({ id }) => id === chosen?.id);
  const shown =
    picked ??
    variants.find((option) => offerOf(option, kit, stock).isAvailable) ??
    variants[0]!;
  const { specs } = shown;
  const offer = offerOf(shown, kit, stock);

  return (
    <li
      className={`relative flex flex-col overflow-hidden rounded-xl ring-1 ${
        picked
          ? 'bg-white ring-3 ring-ink'
          : misfit
            ? 'ring-line'
            : 'bg-tile ring-line hover:bg-white hover:ring-muted'
      }`}
    >
      <ProductTile
        slug={shown.slug}
        specs={specs}
        appearance={shown.appearance}
        sizes="(min-width: 40rem) 20rem, 50vw"
        className={misfit ? 'opacity-45 grayscale' : ''}
      />
      {!misfit && (
        <button
          type="button"
          aria-label={`Listen to ${shown.productName}`}
          aria-pressed={listen.playing === shown.slug}
          // Worked out only now, because it takes a moment for every kit.
          onClick={() => listen.play(soundWith(build, shown), shown.slug)}
          className="keycap absolute top-2 right-2 z-10 grid size-11 cursor-pointer place-items-center"
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path d="M3 7.5h3l4.5-4v13L6 12.5H3z" fill="currentColor" />
            <path
              d="M13 7a4.2 4.2 0 0 1 0 6M15.3 4.7a7.5 7.5 0 0 1 0 10.6"
              className="fill-none stroke-current stroke-[1.6]"
            />
          </svg>
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-3.5">
        <h3 className={`font-semibold ${misfit ? 'text-muted' : ''}`}>
          {misfit ? (
            shown.productName
          ) : (
            <a
              {...linkTo(shown)}
              aria-current={picked ? 'true' : undefined}
              // The whole card can be clicked.
              className="after:absolute after:inset-0 after:rounded-xl"
            >
              {shown.productName}
            </a>
          )}
        </h3>
        {listen.failed === shown.slug && <SoundFailed className="mb-1" />}
        <p className="text-sm text-muted">{specHeadline(specs)}</p>
        {specs.kind === 'keyboard-kit' && (
          <>
            <p className="text-sm text-muted">
              {mountLabels[specs.mount]}
              {specs.otherMounts?.length ? ', and others' : ''}
            </p>
            <p className="text-sm text-muted tabular-nums">
              {sizeOf(shown.slug, specs)}
            </p>
          </>
        )}
        {misfit ? (
          <p className="mt-1.5 text-sm font-medium">
            {misfitText(misfit, kit!.specs)}
          </p>
        ) : (
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 pt-2">
            <p className="text-sm tabular-nums">
              <span className="font-semibold">{formatVnd(offer.priceVnd)}</span>
              {offer.unit}
              {!offer.isAvailable && (
                <span className="ml-2 font-medium text-esc">Sold out</span>
              )}
            </p>
            {variants.length > 1 && (
              <ul className="relative z-10 flex gap-2">
                {variants.map((option) => (
                  <li key={option.id}>
                    <a
                      {...linkTo(option)}
                      aria-label={nameOf(option)}
                      aria-current={option === picked ? 'true' : undefined}
                      title={option.variantName ?? undefined}
                      className="block size-7 rounded-lg ring-1 ring-ink/25 ring-offset-2 ring-offset-white aria-[current=true]:ring-2 aria-[current=true]:ring-ink"
                      style={{ background: option.appearance.base }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/** Specs are the same for all variants of a product. */
const misfitWith = (
  kit: Option<'keyboard-kit'> | null,
  { specs }: AnyOption,
): Misfit | null =>
  kit && specs.kind !== 'keyboard-kit' ? misfitOf(kit.specs, specs) : null;

const sizeOf = (slug: string, specs: Option<'keyboard-kit'>['specs']) => {
  const { width, depth } = shapeOf(slug, specs);
  return `${Math.round(width)} × ${Math.round(depth)} mm`;
};

/** What it costs, once the kit is known for all the switches it takes. */
function offerOf(
  option: AnyOption,
  kit: Option<'keyboard-kit'> | null,
  stock: Stock,
): { priceVnd: number; unit: string; isAvailable: boolean } {
  const isSwitch = option.specs.kind === 'switch';
  if (isSwitch && kit) {
    const { totalVnd, isAvailable } = purchaseOf(option, kit, stock);
    const needed = switchesNeeded(kit);
    return { priceVnd: totalVnd, unit: ` for ${needed} keys`, isAvailable };
  }
  const box = option.boxes[0]!;
  return {
    priceVnd: box.priceVnd,
    unit: isSwitch ? ` per box of ${box.packSize}` : '',
    isAvailable: option.boxes.some(({ sku }) => (stock[sku] ?? 0) > 0),
  };
}

function ruleFor(kind: PartKind, kit: Option<'keyboard-kit'> | null): string {
  switch (kind) {
    case 'keyboard-kit':
      return 'The body of the keyboard. The kit decides how many keys you get and which switches fit.';
    case 'switch':
      if (!kit)
        return 'The part under each key that decides how it feels and sounds.';
      return kit.specs.switchPins === 5
        ? `This kit needs ${switchesNeeded(kit)} switches and takes both 3-pin and 5-pin ones.`
        : `This kit needs ${switchesNeeded(kit)} switches and only takes 3-pin ones.`;
    case 'keycap-set':
      return kit
        ? `The set needs every key of a ${layoutLabels[kit.specs.layout]} layout.`
        : 'The printed caps your fingers touch.';
  }
}
