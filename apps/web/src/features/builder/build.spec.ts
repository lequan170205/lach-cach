import type { Part, ProductSpecs, Stock } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import {
  billOf,
  builderHref,
  misfitOf,
  picksOf,
  readPicks,
  settle,
  surprise,
  switchesNeeded,
  toOptions,
  type SpecsOf,
} from './build';

const kitSpecs = (
  layout: '60' | '65' | '75' | 'tkl',
  switchPins: 3 | 5 = 5,
): SpecsOf<'keyboard-kit'> => ({
  kind: 'keyboard-kit',
  layout,
  switchPins,
  mount: 'gasket',
  caseMaterial: 'abs',
  wireless: false,
});
const switchSpecs = (pins: 3 | 5): SpecsOf<'switch'> => ({
  kind: 'switch',
  pins,
  feel: 'linear',
  actuationGrams: 45,
  travelMm: 4,
  silent: false,
});
const keycapSpecs = (
  ...layouts: SpecsOf<'keycap-set'>['layouts']
): SpecsOf<'keycap-set'> => ({
  kind: 'keycap-set',
  profile: 'cherry',
  material: 'pbt',
  layouts,
});

const part = (
  name: string,
  specs: ProductSpecs,
  variants: [sku: string, priceVnd: number, packSize?: number, base?: string][],
): Part => ({
  slug: name.toLowerCase(),
  name,
  brand: 'Test',
  specs,
  variants: variants.map(([sku, priceVnd, packSize = 1, base = '#111111']) => ({
    sku,
    name: sku,
    priceVnd,
    packSize,
    appearance: { base, detail: '#222222', accent: '#333333' },
  })),
});

const parts = [
  part('Kit60', kitSpecs('60', 3), [['KIT60', 100]]),
  part('Kit75', kitSpecs('75', 5), [
    ['KIT75-A', 300],
    ['KIT75-B', 310, 1, '#abcdef'],
  ]),
  part('Three', switchSpecs(3), [['THREE-35', 10, 35]]),
  part('Five', switchSpecs(5), [
    ['FIVE-35', 20, 35],
    ['FIVE-70', 38, 70],
  ]),
  part('Full', keycapSpecs('60', '65', '75', 'tkl'), [['FULL', 50]]),
  part('Small', keycapSpecs('60', '65'), [['SMALL', 40]]),
];
const options = toOptions(parts);
const plenty: Stock = Object.fromEntries(
  parts.flatMap(({ variants }) => variants.map(({ sku }) => [sku, 25])),
);

const picks = (kit?: string, switches?: string, keycaps?: string) => ({
  'keyboard-kit': kit,
  switch: switches,
  'keycap-set': keycaps,
});

describe('toOptions', () => {
  it('offers every colour of a kit, but only one entry per switch', () => {
    expect(options['keyboard-kit'].map(({ id }) => id)).toEqual([
      'KIT60',
      'KIT75-A',
      'KIT75-B',
    ]);
    expect(options.switch.map(({ id }) => id)).toEqual(['THREE-35', 'FIVE-35']);
  });
});

describe('misfitOf', () => {
  it.each([
    [3, 3, null],
    [3, 5, null],
    [5, 5, null],
    [5, 3, 'too-many-pins'],
  ] as const)(
    'a %d-pin switch on a %d-pin kit: %s',
    (pins, kitPins, reason) => {
      expect(misfitOf(kitSpecs('65', kitPins), switchSpecs(pins))).toBe(reason);
    },
  );

  it('wants keycaps with every key of the layout', () => {
    const set = keycapSpecs('60', '65');
    expect(misfitOf(kitSpecs('65', 5), set)).toBeNull();
    expect(misfitOf(kitSpecs('tkl', 5), set)).toBe('missing-keys');
  });
});

describe('settle', () => {
  it('leaves out what does not go with the kit, and says why', () => {
    const build = settle(options, picks('KIT60', 'FIVE-35', 'SMALL'));

    expect(build.switches).toBeNull();
    expect(build.keycaps?.id).toBe('SMALL');
    expect(build.leftOut).toMatchObject([
      { option: { id: 'FIVE-35' }, reason: 'too-many-pins' },
    ]);
    // The link to share holds only what is really there.
    expect(picksOf(build)).toEqual(picks('KIT60', undefined, 'SMALL'));
  });

  it('keeps everything while there is no kit yet', () => {
    const build = settle(options, picks(undefined, 'FIVE-35', 'SMALL'));
    expect(build).toMatchObject({
      kit: null,
      switches: { id: 'FIVE-35' },
      keycaps: { id: 'SMALL' },
      leftOut: [],
    });
  });

  it('recognises a switch by any of its boxes', () => {
    const build = settle(options, picks(undefined, 'FIVE-70'));
    expect(build.switches?.id).toBe('FIVE-35');
  });

  it('counts picks that are no longer sold', () => {
    expect(settle(options, picks('OLD', 'THREE-35', 'OLD-2')).gone).toBe(2);
    expect(settle(options, {}).gone).toBe(0);
  });
});

describe('switchesNeeded', () => {
  it.each([
    ['', '60', 61],
    ['', '75', 82],
    ['', 'tkl', 87],
    ['keychron-q1-max', '75', 81],
    ['aula-f75', '75', 80],
    ['zuoya-gmk67', '65', 66],
  ] as const)('"%s" with %s%% has %d keys', (slug, layout, keys) => {
    expect(switchesNeeded({ slug, specs: kitSpecs(layout) })).toBe(keys);
  });

  it('forgets the keys of a kit that became another layout', () => {
    const changed = { slug: 'keychron-q1-max', specs: kitSpecs('60') };
    expect(switchesNeeded(changed)).toBe(61);
  });
});

describe('billOf', () => {
  const complete = settle(options, picks('KIT75-B', 'FIVE-35', 'FULL'));

  it('buys enough switches in the cheapest boxes', () => {
    expect(billOf(complete, plenty)).toMatchObject({
      totalVnd: 310 + 20 + 38 + 50,
      isComplete: true,
      isAvailable: true,
      cartLines: [
        { sku: 'KIT75-B', quantity: 1 },
        { sku: 'FIVE-35', quantity: 1 },
        { sku: 'FIVE-70', quantity: 1 },
        { sku: 'FULL', quantity: 1 },
      ],
    });
  });

  it('switches to other boxes when one size is sold out', () => {
    const bill = billOf(complete, { ...plenty, 'FIVE-70': 0 });
    expect(bill?.cartLines).toContainEqual({ sku: 'FIVE-35', quantity: 3 });
    expect(bill?.isAvailable).toBe(true);
  });

  it('still shows the price of what is sold out', () => {
    const bill = billOf(complete, { ...plenty, 'FIVE-35': 1, 'FIVE-70': 0 });
    expect(bill).toMatchObject({
      isAvailable: false,
      lines: { switch: { isAvailable: false, totalVnd: 58 } },
    });
  });

  it('adds up what is there while parts are missing', () => {
    expect(
      billOf(settle(options, picks('KIT60', 'THREE-35')), plenty),
    ).toMatchObject({
      totalVnd: 100 + 2 * 10,
      isComplete: false,
      lines: { 'keycap-set': null },
    });
    expect(billOf(settle(options, picks(undefined, 'FIVE-35')), plenty)).toBe(
      null,
    );
  });
});

describe('surprise', () => {
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
  const everyDraw = steps.flatMap((a) =>
    steps.flatMap((b) => steps.map((c) => [a, b, c])),
  );

  it('always gives a build that fits and is in stock', () => {
    const stock = { ...plenty, 'KIT75-A': 0, 'THREE-35': 1 };
    for (const draw of everyDraw) {
      const numbers = [...draw];
      const build = settle(
        options,
        surprise(options, stock, () => numbers.shift()!)!,
      );
      expect(build.leftOut).toEqual([]);
      expect(billOf(build, stock)).toMatchObject({
        isComplete: true,
        isAvailable: true,
      });
    }
  });

  it('gives up when nothing fits', () => {
    // Only the 3-pin kit is left, and no switch for it.
    const stock = { ...plenty, 'KIT75-A': 0, 'KIT75-B': 0, 'THREE-35': 0 };
    expect(surprise(options, stock)).toBeNull();
  });
});

it('survives the trip through a link', () => {
  const build = picks('KIT75-A', undefined, 'FULL');
  const { searchParams } = new URL(builderHref(build), 'http://shop.test');
  expect(readPicks((name) => searchParams.get(name))).toEqual(build);
});
