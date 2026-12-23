import type { Part, Stock } from '@shop/contracts';
import { matOf } from '@/features/catalog/art/mat';
import {
  billOf,
  builderHref,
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
const picks: Picks[] = [
  ['MIST65-NAVY', 'STEADYRED-35', 'LIGHTHOUSE-CHERRY'],
  ['CLOUD65L-INK', 'SNAPPYBLUE-35', 'FLOATINGMARKET-CHERRY'],
  ['CLOUD65L-MINT', 'CLEARBROOK-35', 'POSTOFFICE-OEM'],
  ['MIST65-CORAL', 'TIMBERBROWN-35', 'WHITEPAPER-CHERRY'],
  ['CLOUD65L-ROSE', 'HUSH-35', 'PEBBLE-LILAC'],
].map(([kit, switches, keycaps]) => ({
  'keyboard-kit': kit,
  switch: switches,
  'keycap-set': keycaps,
}));

export const featuredSkus = (parts: Part[]): string[] => {
  const wanted = new Set(picks.flatMap((each) => Object.values(each)));
  return parts
    .filter(({ variants }) => variants.some(({ sku }) => wanted.has(sku)))
    .flatMap(({ variants }) => variants.map(({ sku }) => sku));
};

/** Those that can be ordered today, with what they cost today. */
export function featuredBuilds(parts: Part[], stock: Stock) {
  const options = toOptions(parts);
  return picks.flatMap((each) => {
    const build = settle(options, each);
    const { kit, switches, keycaps } = build;
    const bill = billOf(build, stock);
    if (!kit || !switches || !keycaps || !bill?.isAvailable) return [];
    return {
      name: keycaps.productName,
      picks: picksOf(build),
      href: builderHref(picksOf(build)),
      layout: kit.specs.layout,
      mat: matOf(kit.appearance),
      kit: kit.appearance,
      switches: switches.appearance,
      keycaps: keycaps.appearance,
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
