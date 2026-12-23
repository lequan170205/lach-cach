import type { Part, Stock } from '@shop/contracts';
import { matOf } from '@/features/catalog/art/mat';
import { pictureOfBuild } from '@/features/catalog/art/pictures';
import {
  billOf,
  builderHref,
  modelOf,
  picksOf,
  settle,
  slots,
  toOptions,
  type Picks,
} from './build';
import { nameOf } from './describe';

/**
 * Keyboards the shop puts together itself. All are 65% boards, so that one can
 * take the place of another. The first is the one in `art/showcase.ts`.
 */
export const featuredPicks = [
  ['NEO65-NAVY', 'HOLYPANDA-35', 'MITO-CANVAS'],
  ['QK65-PINK', 'INKRED-35', 'GMK-OLIVIA'],
  ['NEO65-RETRO', 'NKCREAM-35', 'AKKO-9009'],
  ['QK65-LILAC', 'TEALIOS-70', 'GMK-BOTANICAL'],
  ['GMK67-BLACK', 'MXRED-45', 'DOMIKEY-DOLCH'],
].map(toPicks);

/** For whoever knows what they want, but not what it is called. */
export const purposes: { name: string; picks: Picks; maxVnd?: number }[] = [
  {
    name: 'Quiet enough to share a room',
    picks: toPicks(['M1V5-WHITE', 'SILENTPINK-35', 'KCOEM-BLUISH']),
  },
  {
    name: 'Everything for under four million',
    maxVnd: 4_000_000,
    picks: toPicks(['F75-GREEN', 'MXRED-45', 'AKKO-9009']),
  },
  {
    name: 'A click with every letter',
    picks: toPicks(['HI75-GREEN', 'MXBLUE-45', 'KCXDA-RETRO']),
  },
];

function toPicks([kit, switches, keycaps]: string[]): Picks {
  return { 'keyboard-kit': kit, switch: switches, 'keycap-set': keycaps };
}

const allPicks = [...featuredPicks, ...purposes.map(({ picks }) => picks)];

export const featuredSkus = (parts: Part[]): string[] => {
  const wanted = new Set(allPicks.flatMap((each) => Object.values(each)));
  return parts
    .filter(({ variants }) => variants.some(({ sku }) => wanted.has(sku)))
    .flatMap(({ variants }) => variants.map(({ sku }) => sku));
};

/** Those that can be ordered today, with what they cost today. */
export function featuredBuilds(
  parts: Part[],
  stock: Stock,
  wanted: Picks[] = featuredPicks,
) {
  const options = toOptions(parts);
  return wanted.flatMap((each) => {
    const build = settle(options, each);
    const { kit, switches, keycaps } = build;
    const bill = billOf(build, stock);
    if (!kit || !switches || !keycaps || !bill?.isAvailable) return [];
    return {
      name: keycaps.productName,
      picks: picksOf(build),
      href: builderHref(picksOf(build)),
      mat: matOf(kit.appearance),
      keyboard: {
        picture: pictureOfBuild(Object.values(each)),
        ...modelOf(kit, switches, keycaps),
      },
      totalVnd: bill.totalVnd,
      parts: slots.map(([kind, slot]) => ({
        kind,
        name: nameOf(build[slot]!),
        totalVnd: bill.lines[kind]!.totalVnd,
      })),
    };
  });
}

export type FeaturedBuild = ReturnType<typeof featuredBuilds>[number];
