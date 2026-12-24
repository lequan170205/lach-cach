import {
  KEYCAP_MATERIALS,
  KEYCAP_PROFILES,
  LAYOUTS,
  PLATES,
  SWITCH_PLASTICS,
  type ProductSpecs,
} from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import {
  characterOf,
  describe as wordsFor,
  gramsOf,
  heardToneOfKeycaps,
  limited,
  lubedTone,
  minus,
  responseAt,
  toneBetween,
  toneOfBoard,
  toneOfKeycaps,
  type Board,
  type SwitchBuild,
  type Tone,
} from './tone';
import { stock, type Tuning } from './tuning';

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

/** Every tenth of an octave that a small speaker can play. */
const pitches = Array.from({ length: 66 }, (_, i) => 110 * 2 ** (i / 10));
/** Where two sounds differ most, in decibels. */
const apart = (a: Tone, b: Tone) =>
  Math.max(...pitches.map((hz) => Math.abs(responseAt(minus(a, b), hz))));
/** About what somebody notices when one follows the other. */
const HEARD = 1;

const everyPair = <Item>(items: readonly Item[]) =>
  items.flatMap((one, i) =>
    items.slice(i + 1).map((other) => [one, other] as const),
  );

const board = (
  tuning: Partial<Tuning> = {},
  specs: Partial<Board['specs']> = {},
) =>
  toneOfBoard({
    specs: {
      ...{ layout: '75', mount: 'gasket', caseMaterial: 'aluminium' },
      ...specs,
    },
    tuning: { ...stock, ...tuning },
  });
const keycaps = (specs: Partial<SpecsOf<'keycap-set'>> = {}) =>
  heardToneOfKeycaps({
    ...{ kind: 'keycap-set', profile: 'cherry', material: 'pbt' },
    ...{ layouts: ['65'], ...specs },
  });

describe('every detail can be heard', () => {
  it.each(everyPair(PLATES))('a plate of %s or %s', (one, other) => {
    expect(
      apart(board({ plate: one }), board({ plate: other })),
    ).toBeGreaterThan(HEARD);
  });

  it.each<[string, Partial<Tuning>]>([
    ['less foam', { foam: 'case' }],
    ['no foam', { foam: 'none' }],
    ['tape', { tape: true }],
    ['a bare desk', { desk: 'bare' }],
  ])('%s', (_, tuning) => {
    expect(apart(board(tuning), board())).toBeGreaterThan(HEARD);
  });

  it('grease in the switches', () => {
    expect(apart(lubedTone, minus(lubedTone, lubedTone))).toBeGreaterThan(
      HEARD,
    );
  });

  it.each(everyPair(['gasket', 'leaf-spring', 'top', 'tray'] as const))(
    'a case with a %s or a %s mount',
    (one, other) => {
      expect(
        apart(board({}, { mount: one }), board({}, { mount: other })),
      ).toBeGreaterThan(HEARD);
    },
  );

  it.each(everyPair(KEYCAP_PROFILES))('keycaps in %s or %s', (one, other) => {
    // With the same plastic, the next shape is only a small step. OSA is a
    // rounder OEM, and KSA a copy of SA with steeper rows.
    const areCloseRelatives = ['oem,osa', 'ksa,sa'].includes(`${one},${other}`);
    const least = areCloseRelatives ? 0 : HEARD / 2;
    expect(
      apart(keycaps({ profile: one }), keycaps({ profile: other })),
    ).toBeGreaterThan(least);
  });

  it.each(everyPair(KEYCAP_MATERIALS))('keycaps of %s or %s', (one, other) => {
    expect(
      apart(keycaps({ material: one }), keycaps({ material: other })),
    ).toBeGreaterThan(HEARD);
  });

  it('thicker keycaps, which also sound deeper', () => {
    const [thin, thick] = [1.1, 1.6].map((thicknessMm) =>
      keycaps({ thicknessMm }),
    );
    expect(apart(thin!, thick!)).toBeGreaterThan(HEARD);
    expect(characterOf(thick!).bright).toBeLessThan(characterOf(thin!).bright);
  });

  const plain: SwitchBuild = {
    ...{ feel: 'linear', silent: false, actuationGrams: 50, travelMm: 4 },
    ...{ top: 'nylon', bottom: 'nylon', stem: 'pom' },
  };

  it.each(SWITCH_PLASTICS.filter((plastic) => plastic !== 'nylon'))(
    'a switch housing of %s instead of nylon',
    (plastic) => {
      const tone = toneBetween(
        { ...plain, top: plastic, bottom: plastic },
        plain,
      );
      expect(apart(tone, toneBetween(plain, plain))).toBeGreaterThan(HEARD);
    },
  );

  it('a switch that lands earlier', () => {
    const tone = toneBetween({ ...plain, travelMm: 3.4 }, plain);
    expect(responseAt(tone, 2700)).toBeGreaterThan(HEARD);
  });
});

it('gets a little deeper with every size', () => {
  const lows = LAYOUTS.map((layout) => responseAt(board({}, { layout }), 150));
  expect(lows).toEqual(lows.toSorted((a, b) => a - b));
});

it('weighs a keycap about as much as a real one', () => {
  const grams = (specs: Partial<SpecsOf<'keycap-set'>>) =>
    gramsOf({
      ...{ kind: 'keycap-set', profile: 'cherry', material: 'pbt' },
      ...{ layouts: ['65'], ...specs },
    });
  expect(grams({})).toBeGreaterThan(0.9);
  expect(grams({})).toBeLessThan(1.6);
  // The maker says 3.3 to 3.5 grams.
  expect(grams({ material: 'ceramic' })).toBeGreaterThan(3);
  expect(grams({ material: 'ceramic' })).toBeLessThan(5);
});

it('changes nothing about what was recorded', () => {
  expect(limited(minus(toneOfKeycaps(), toneOfKeycaps()))).toEqual(
    toneOfKeycaps().map(() => 0),
  );
});

it('never goes further than a keyboard can', () => {
  const tone = limited(toneOfKeycaps().map((_, i) => (i % 2 ? 40 : -40)));
  expect(Math.max(...tone.map(Math.abs))).toBe(14);
});

it('finds words for a difference', () => {
  const change = (tuning: Partial<Tuning>) =>
    wordsFor(minus(board(tuning), board({ plate: 'aluminium' })));
  expect(change({ plate: 'brass' })).toMatch(/brighter.*rings longer/);
  expect(change({ plate: 'pom' })).toMatch(/deeper.*stops sooner/);
  expect(change({ plate: 'aluminium' })).toBe('hardly changes');
});
