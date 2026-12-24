import {
  MAX_LINE_QUANTITY,
  type Appearance,
  type CartLine,
  type Part,
  type PartKind,
  type ProductSpecs,
  type ProductVariant,
  type Stock,
} from '@shop/contracts';
import { mountsOf } from '@/features/catalog/labels';
import { layoutOf } from '@/features/model/layouts';
import { readTuning, writeTuning, type Tuning } from '@/features/sound/tuning';
import { toQuery } from '@/shared/search-params';
import { cheapestBoxes } from './boxes';

/** Instead of a SKU: the customer has these already. */
export const OWN = 'own';

export type SpecsOf<Kind extends PartKind> = Extract<
  ProductSpecs,
  { kind: Kind }
>;

/** One thing to choose: a kit in one colour, or a switch in all its box sizes. */
export interface Option<Kind extends PartKind> {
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
export type AnyOption<Kind extends PartKind = PartKind> = {
  [Each in Kind]: Option<Each>;
}[Kind];

export type Options = { [Kind in PartKind]: Option<Kind>[] };

/** SKUs as they come from the link: perhaps outdated, perhaps not compatible. */
export type Picks = { [Kind in PartKind]?: string } & {
  /** The SKU of the service that puts it together. */
  assembly?: string;
  /** What is different inside, as `writeTuning` writes it. */
  tuning?: string;
};

export type Misfit = 'too-many-pins' | 'missing-keys';

export interface Build {
  kit: Option<'keyboard-kit'> | null;
  switches: Option<'switch'> | null;
  keycaps: Option<'keycap-set'> | null;
  /** Picked, but not possible with this kit. */
  leftOut: { option: AnyOption<'switch' | 'keycap-set'>; reason: Misfit }[];
  /** How many picks are no longer sold. */
  gone: number;
  /** What the customer has at home and does not need to buy. */
  own: PartKind[];
  /** The shop puts it together, if all the parts come from the shop. */
  assembly: ProductVariant | null;
  /** What it sounds like depends on this too. */
  tuning: Tuning;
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

const oneByOne = <Kind extends PartKind>(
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
export function settle(
  options: Options,
  picks: Picks,
  services: ProductVariant[] = [],
): Build {
  const find = <Kind extends PartKind>(kind: Kind) =>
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
    own: (['switch', 'keycap-set'] as const).filter(
      (kind) => picks[kind] === OWN,
    ),
    assembly: null,
    tuning: readTuning(picks.tuning),
  };
  const wanted = slots.filter(([kind]) => picks[kind] && picks[kind] !== OWN);
  build.gone = wanted.filter(([, slot]) => !build[slot]).length;

  if (!kit) return build;
  build.tuning = tuningFor(kit.specs, build.tuning);
  for (const slot of ['switches', 'keycaps'] as const) {
    const option = build[slot];
    const reason = option && misfitOf(kit.specs, option.specs);
    if (reason) {
      build.leftOut.push({ option, reason });
      build[slot] = null;
    }
  }
  if (canAssemble(build)) {
    build.assembly = services.find(({ sku }) => sku === picks.assembly) ?? null;
  }
  return build;
}

export const hasFixedPlate = ({ mount }: SpecsOf<'keyboard-kit'>): boolean =>
  mount === 'integrated-plate';

/** Without what cannot be done to this kit. */
function tuningFor(specs: SpecsOf<'keyboard-kit'>, tuning: Tuning): Tuning {
  const { mount, plate } = tuning;
  const [, ...others] = mountsOf(specs);
  return {
    ...tuning,
    mount: others.find((each) => each === mount),
    plate: hasFixedPlate(specs) ? undefined : plate,
  };
}

/** Nobody can test a keyboard of which half is at the customer's home. */
export const canAssemble = ({ kit, switches, keycaps }: Build): boolean =>
  Boolean(kit && switches && keycaps);

/** The ways in which the shop puts a keyboard together, cheapest first. */
export const servicesIn = (parts: Part[]): ProductVariant[] =>
  parts
    .filter(({ specs }) => specs.kind === 'service')
    .flatMap(({ variants }) => variants)
    .sort((a, b) => a.priceVnd - b.priceVnd);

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
    specs: switches.specs,
    appearance: switches.appearance,
  },
  keycaps: keycaps && {
    specs: keycaps.specs,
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
] as const satisfies [PartKind, keyof Build][];

export const missingFrom = (build: Build): PartKind[] =>
  slots
    .filter(([kind, slot]) => !build[slot] && !build.own.includes(kind))
    .map(([kind]) => kind);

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
        limit: limitOf(sku),
      })),
    );

  const inStock = buy((sku) => Math.min(stock[sku] ?? 0, MAX_LINE_QUANTITY));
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
  lines: Record<PartKind, Purchase | null>;
  /** Of everything chosen so far. */
  totalVnd: number;
  isComplete: boolean;
  isAvailable: boolean;
  cartLines: CartLine[];
}

/** @returns null without a kit, which decides how many switches it takes. */
export function billOf(build: Build, stock: Stock): Bill | null {
  const { kit, switches, keycaps, assembly } = build;
  if (!kit) return null;
  const lines = {
    'keyboard-kit': purchaseOf(kit, kit, stock),
    switch: switches && purchaseOf(switches, kit, stock),
    'keycap-set': keycaps && purchaseOf(keycaps, kit, stock),
  };
  const chosen = Object.values(lines).filter((line) => line !== null);
  return {
    lines,
    totalVnd: chosen.reduce(
      (sum, { totalVnd }) => sum + totalVnd,
      assembly?.priceVnd ?? 0,
    ),
    isComplete: missingFrom(build).length === 0,
    isAvailable:
      chosen.every(({ isAvailable }) => isAvailable) &&
      (!assembly || (stock[assembly.sku] ?? 0) > 0),
    cartLines: [
      ...chosen.flatMap(({ boxes }) =>
        boxes.map(({ variant, quantity }) => ({ sku: variant.sku, quantity })),
      ),
      ...(assembly ? [{ sku: assembly.sku, quantity: 1 }] : []),
    ],
  };
}

// ---- The link is the saved build: there is nothing else to store.

const PATH = '/builder';
const paramNames = {
  'keyboard-kit': 'kit',
  switch: 'switch',
  'keycap-set': 'keycap',
} as const satisfies Record<PartKind, string>;

export const readPicks = (read: (name: string) => string | null): Picks => ({
  'keyboard-kit': read(paramNames['keyboard-kit']) ?? undefined,
  switch: read(paramNames.switch) ?? undefined,
  'keycap-set': read(paramNames['keycap-set']) ?? undefined,
  assembly: read('assembly') ?? undefined,
  // Read once, so that nothing unknown gets into other links.
  tuning: writeTuning(readTuning(read('sound'))),
});

/** What the page shows. Not part of the build, so shared links go without. */
export const STEPS = ['kit', 'switches', 'keycaps', 'sound', 'finish'] as const;
export type Step = (typeof STEPS)[number];

const stepFor = {
  'keyboard-kit': 'kit',
  switch: 'switches',
  'keycap-set': 'keycaps',
} as const satisfies Record<PartKind, Step>;

/** Where to go on: the first part that is missing. */
export const nextStep = (build: Build): Step => {
  const [missing] = missingFrom(build);
  return missing ? stepFor[missing] : 'finish';
};

export const readStep = (value: string | null): Step | undefined =>
  STEPS.find((step) => step === value);

export const queryOf = (picks: Picks, step?: Step): string =>
  toQuery({
    [paramNames['keyboard-kit']]: picks['keyboard-kit'],
    [paramNames.switch]: picks.switch,
    [paramNames['keycap-set']]: picks['keycap-set'],
    assembly: picks.assembly,
    sound: picks.tuning,
    step,
  });

export const builderHref = (picks: Picks, step?: Step): string =>
  PATH + queryOf(picks, step);

export const guideHref = (picks: Picks): string =>
  `${PATH}/guide${queryOf(picks)}`;

/** Only what is really in the build, so a shared link opens without a warning. */
export const picksOf = ({
  kit,
  switches,
  keycaps,
  own,
  assembly,
  tuning,
}: Build): Picks => ({
  'keyboard-kit': kit?.id,
  switch: own.includes('switch') ? OWN : switches?.id,
  'keycap-set': own.includes('keycap-set') ? OWN : keycaps?.id,
  assembly: assembly?.sku,
  tuning: writeTuning(tuning),
});

/** The build in a list of SKUs, or null unless there is exactly one kit. */
export function picksFrom(options: Options, skus: string[]): Picks | null {
  const [kits, switches, keycaps] = slots.map(([kind]) =>
    (options[kind] as AnyOption[]).filter(({ boxes }) =>
      boxes.some(({ sku }) => skus.includes(sku)),
    ),
  );
  if (kits!.length !== 1) return null;
  return {
    'keyboard-kit': kits![0]!.id,
    switch: switches![0]?.id ?? OWN,
    'keycap-set': keycaps![0]?.id ?? OWN,
  };
}
