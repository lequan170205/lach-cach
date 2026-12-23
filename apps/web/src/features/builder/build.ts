import {
  MAX_LINE_QUANTITY,
  type Appearance,
  type CartLine,
  type Part,
  type ProductKind,
  type ProductSpecs,
  type ProductVariant,
  type Stock,
} from '@shop/contracts';
import { layoutOf } from '@/features/model/layouts';
import { toQuery } from '@/shared/search-params';
import { cheapestBoxes } from './boxes';

export type SpecsOf<Kind extends ProductKind> = Extract<
  ProductSpecs,
  { kind: Kind }
>;

/** One thing to choose: a kit in one colour, or a switch in all its box sizes. */
export interface Option<Kind extends ProductKind> {
  /** The first of its SKUs, which stands for it in links. */
  id: string;
  slug: string;
  productName: string;
  /** Null for a switch, whose variants are only box sizes. */
  variantName: string | null;
  specs: SpecsOf<Kind>;
  appearance: Appearance;
  boxes: ProductVariant[];
}

/** An option of a kind that is only known at run time. */
export type AnyOption<Kind extends ProductKind = ProductKind> = {
  [Each in Kind]: Option<Each>;
}[Kind];

export type Options = { [Kind in ProductKind]: Option<Kind>[] };

/** SKUs as they come from the link: perhaps outdated, perhaps not compatible. */
export type Picks = { [Kind in ProductKind]?: string };

export type Misfit = 'too-many-pins' | 'missing-keys';

export interface Build {
  kit: Option<'keyboard-kit'> | null;
  switches: Option<'switch'> | null;
  keycaps: Option<'keycap-set'> | null;
  /** Picked, but not possible with this kit. */
  leftOut: { option: AnyOption<'switch' | 'keycap-set'>; reason: Misfit }[];
  /** How many picks are no longer sold. */
  gone: number;
}

export function toOptions(parts: Part[]): Options {
  const options: Options = { 'keyboard-kit': [], switch: [], 'keycap-set': [] };
  for (const part of parts) {
    const { specs } = part;
    switch (specs.kind) {
      case 'keyboard-kit':
        options[specs.kind].push(...oneByOne(part, specs));
        break;
      case 'switch':
        options[specs.kind].push(...byColour(part, specs));
        break;
      case 'keycap-set':
        options[specs.kind].push(...oneByOne(part, specs));
        break;
    }
  }
  return options;
}

const oneByOne = <Kind extends ProductKind>(
  { slug, name, variants }: Part,
  specs: SpecsOf<Kind>,
): Option<Kind>[] =>
  variants.map((variant) => ({
    id: variant.sku,
    slug,
    productName: name,
    variantName: variant.name,
    specs,
    appearance: variant.appearance,
    boxes: [variant],
  }));

/** Boxes of the same switch are one choice. How to buy it is our problem. */
const byColour = (
  { slug, name, variants }: Part,
  specs: SpecsOf<'switch'>,
): Option<'switch'>[] =>
  [
    ...Map.groupBy(variants, ({ appearance }) =>
      [appearance.base, appearance.detail, appearance.accent].join(),
    ).values(),
  ].map((boxes) => ({
    id: boxes[0]!.sku,
    slug,
    productName: name,
    variantName: null,
    specs,
    appearance: boxes[0]!.appearance,
    boxes,
  }));

/** @returns why the part cannot go on this kit, or null if it can. */
export function misfitOf(
  kit: SpecsOf<'keyboard-kit'>,
  part: SpecsOf<'switch'> | SpecsOf<'keycap-set'>,
): Misfit | null {
  if (part.kind === 'switch') {
    // Three pins go into a board made for five, but not the other way round.
    return part.pins > kit.switchPins ? 'too-many-pins' : null;
  }
  return part.layouts.includes(kit.layout) ? null : 'missing-keys';
}

/**
 * Turns picks into something that can really be put together. The kit decides:
 * a switch or keycap set that does not go with it is left out. It stays in the
 * picks, so going back to the previous kit brings it back.
 */
export function settle(options: Options, picks: Picks): Build {
  const find = <Kind extends ProductKind>(kind: Kind) =>
    options[kind].find(({ boxes }) =>
      boxes.some(({ sku }) => sku === picks[kind]),
    ) ?? null;

  const kit = find('keyboard-kit');
  const build: Build = {
    kit,
    switches: find('switch'),
    keycaps: find('keycap-set'),
    leftOut: [],
    gone: 0,
  };
  build.gone =
    Object.values(picks).filter(Boolean).length -
    [build.kit, build.switches, build.keycaps].filter(Boolean).length;

  if (!kit) return build;
  for (const slot of ['switches', 'keycaps'] as const) {
    const option = build[slot];
    const reason = option && misfitOf(kit.specs, option.specs);
    if (reason) {
      build.leftOut.push({ option, reason });
      build[slot] = null;
    }
  }
  return build;
}

/** What the 3D model has to show. */
export const modelOf = <
  Part extends Build['switches'],
  Caps extends Build['keycaps'],
>(
  kit: Option<'keyboard-kit'>,
  switches: Part,
  keycaps: Caps,
) => ({
  kit: { slug: kit.slug, specs: kit.specs, appearance: kit.appearance },
  switches: switches && {
    slug: switches.slug,
    appearance: switches.appearance,
  },
  keycaps: keycaps && {
    profile: keycaps.specs.profile,
    appearance: keycaps.appearance,
  },
});

/** One switch goes under every key, so the drawing and the bill cannot differ. */
export const switchesNeeded = ({
  slug,
  specs,
}: Pick<Option<'keyboard-kit'>, 'slug' | 'specs'>): number =>
  layoutOf(slug, specs.layout).keys.length;

export interface Purchase {
  boxes: { variant: ProductVariant; quantity: number }[];
  totalVnd: number;
  isAvailable: boolean;
}

/** The parts of a build, in the order in which they are best chosen. */
export const slots = [
  ['keyboard-kit', 'kit'],
  ['switch', 'switches'],
  ['keycap-set', 'keycaps'],
] as const satisfies [ProductKind, keyof Build][];

export const missingFrom = (build: Build): ProductKind[] =>
  slots.filter(([, slot]) => !build[slot]).map(([kind]) => kind);

/** What to buy for one part of a build with this kit. */
export function purchaseOf(
  option: AnyOption,
  kit: Option<'keyboard-kit'>,
  stock: Stock,
): Purchase {
  const needed = option.specs.kind === 'switch' ? switchesNeeded(kit) : 1;
  const buy = (limitOf: (sku: string) => number) =>
    cheapestBoxes(
      needed,
      option.boxes.map(({ sku, packSize, priceVnd }) => ({
        sku,
        pieces: packSize,
        priceVnd,
        limit: Math.min(limitOf(sku), MAX_LINE_QUANTITY),
      })),
    );

  const inStock = buy((sku) => stock[sku] ?? 0);
  // When there is too little, still say what it would cost.
  const counts = inStock ?? buy(() => Infinity) ?? new Map<string, number>();
  const boxes = option.boxes
    .filter(({ sku }) => counts.has(sku))
    .map((variant) => ({ variant, quantity: counts.get(variant.sku)! }));
  return {
    boxes,
    totalVnd: boxes.reduce(
      (sum, { variant, quantity }) => sum + variant.priceVnd * quantity,
      0,
    ),
    isAvailable: inStock !== null,
  };
}

export interface Bill {
  /** Null for a part that is not chosen yet. */
  lines: Record<ProductKind, Purchase | null>;
  /** Of the parts chosen so far. */
  totalVnd: number;
  isComplete: boolean;
  isAvailable: boolean;
  cartLines: CartLine[];
}

/** @returns null without a kit, which decides how many switches it takes. */
export function billOf(build: Build, stock: Stock): Bill | null {
  const { kit, switches, keycaps } = build;
  if (!kit) return null;
  const lines = {
    'keyboard-kit': purchaseOf(kit, kit, stock),
    switch: switches && purchaseOf(switches, kit, stock),
    'keycap-set': keycaps && purchaseOf(keycaps, kit, stock),
  };
  const chosen = Object.values(lines).filter((line) => line !== null);
  return {
    lines,
    totalVnd: chosen.reduce((sum, { totalVnd }) => sum + totalVnd, 0),
    isComplete: chosen.length === 3,
    isAvailable: chosen.every(({ isAvailable }) => isAvailable),
    cartLines: chosen.flatMap(({ boxes }) =>
      boxes.map(({ variant, quantity }) => ({ sku: variant.sku, quantity })),
    ),
  };
}

/** A complete build that can be ordered now, or null if the shop is that empty. */
export function surprise(
  options: Options,
  stock: Stock,
  random: () => number = Math.random,
): Picks | null {
  const oneOf = <Item>(items: Item[]): Item | undefined =>
    items[Math.floor(random() * items.length)];
  const fitting = <Kind extends 'switch' | 'keycap-set'>(
    kind: Kind,
    kit: Option<'keyboard-kit'>,
  ) =>
    (options[kind] as AnyOption<'switch' | 'keycap-set'>[]).filter(
      (option) =>
        !misfitOf(kit.specs, option.specs) &&
        purchaseOf(option, kit, stock).isAvailable,
    );

  const kit = oneOf(
    options['keyboard-kit'].filter(
      (each) =>
        purchaseOf(each, each, stock).isAvailable &&
        fitting('switch', each).length > 0 &&
        fitting('keycap-set', each).length > 0,
    ),
  );
  if (!kit) return null;
  return {
    'keyboard-kit': kit.id,
    switch: oneOf(fitting('switch', kit))?.id,
    'keycap-set': oneOf(fitting('keycap-set', kit))?.id,
  };
}

// ---- The link is the saved build: there is nothing else to store.

const PATH = '/builder';
const paramNames = {
  'keyboard-kit': 'kit',
  switch: 'switch',
  'keycap-set': 'keycap',
} as const satisfies Record<ProductKind, string>;

export const readPicks = (read: (name: string) => string | null): Picks => ({
  'keyboard-kit': read(paramNames['keyboard-kit']) ?? undefined,
  switch: read(paramNames.switch) ?? undefined,
  'keycap-set': read(paramNames['keycap-set']) ?? undefined,
});

export const queryOf = (picks: Picks): string =>
  toQuery({
    [paramNames['keyboard-kit']]: picks['keyboard-kit'],
    [paramNames.switch]: picks.switch,
    [paramNames['keycap-set']]: picks['keycap-set'],
  });

export const builderHref = (picks: Picks): string => PATH + queryOf(picks);

/** Only what is really in the build, so a shared link opens without a warning. */
export const picksOf = ({ kit, switches, keycaps }: Build): Picks => ({
  'keyboard-kit': kit?.id,
  switch: switches?.id,
  'keycap-set': keycaps?.id,
});
