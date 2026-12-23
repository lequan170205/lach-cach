import type { ProductKind, Stock } from '@shop/contracts';
import type { MouseEvent } from 'react';
import { ProductTile } from '@/features/catalog/art/product-art';
import { layoutLabels, specHeadline } from '@/features/catalog/labels';
import { formatVnd } from '@/shared/format';
import {
  builderHref,
  misfitOf,
  purchaseOf,
  switchesNeeded,
  type AnyOption,
  type Misfit,
  type Option,
  type Picks,
} from '../build';
import { misfitText, nameOf } from '../describe';

export const sections = {
  'keyboard-kit': { id: 'kit', heading: 'Kit', wanted: 'a kit' },
  switch: { id: 'switch', heading: 'Switches', wanted: 'switches' },
  'keycap-set': { id: 'keycap', heading: 'Keycaps', wanted: 'keycaps' },
} as const satisfies Record<
  ProductKind,
  { id: string; heading: string; wanted: string }
>;

export function PartPicker({
  kind,
  options,
  kit,
  chosen,
  picks,
  stock,
  onPick,
}: {
  kind: ProductKind;
  options: AnyOption[];
  kit: Option<'keyboard-kit'> | null;
  chosen: AnyOption | null;
  picks: Picks;
  stock: Stock;
  onPick: (picks: Picks) => void;
}) {
  const { id, heading } = sections[kind];
  const products = [...Map.groupBy(options, ({ slug }) => slug).values()].map(
    (variants) => ({ variants, misfit: misfitWith(kit, variants[0]!) }),
  );
  // What fits comes first, or a phone would show nothing but locked parts.
  products.sort(
    (a, b) => Number(a.misfit !== null) - Number(b.misfit !== null),
  );

  return (
    // Below the sticky board on a phone.
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-44 sm:scroll-mt-72 lg:scroll-mt-6"
    >
      <h2
        id={`${id}-heading`}
        className="text-2xl font-extrabold tracking-tight"
      >
        {heading}
      </h2>
      <p className="mt-1 text-sm text-muted">{ruleFor(kind, kit)}</p>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-2">
        {products.map(({ variants, misfit }) => (
          <Product
            key={variants[0]!.slug}
            variants={variants}
            misfit={misfit}
            kit={kit}
            chosen={chosen}
            stock={stock}
            linkTo={(option) => {
              const next = { ...picks, [kind]: option.id };
              return {
                // Works as a plain link until the scripts have loaded.
                href: builderHref(next),
                onClick: (event: MouseEvent) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  onPick(next);
                },
              };
            }}
          />
        ))}
      </ul>
    </section>
  );
}

function Product({
  variants,
  misfit,
  kit,
  chosen,
  stock,
  linkTo,
}: {
  variants: AnyOption[];
  misfit: Misfit | null;
  kit: Option<'keyboard-kit'> | null;
  chosen: AnyOption | null;
  stock: Stock;
  linkTo: (option: AnyOption) => {
    href: string;
    onClick: (event: MouseEvent) => void;
  };
}) {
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
        <p className="text-sm text-muted">{specHeadline(specs)}</p>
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

function ruleFor(
  kind: ProductKind,
  kit: Option<'keyboard-kit'> | null,
): string {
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
