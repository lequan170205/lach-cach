import {
  KEYCAP_MATERIALS,
  MOUNTS,
  KEYCAP_PROFILES,
  LAYOUTS,
  SWITCH_PLASTICS,
  type ProductSpecs,
} from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import measured from '../../../scripts/measured.json';
import {
  add,
  characterOf,
  describe as wordsFor,
  filtersBetween,
  filtersOf,
  gramsOf,
  heardToneOfKeycaps,
  limited,
  lubedTone,
  minus,
  responseAt,
  ringsIn,
  toneBetween,
  toneOfBoard,
  toneOfKeycaps,
  type Board,
  type SwitchBuild,
  type Tone,
} from './tone';
import { firmMounts } from '@/features/mounts/mounts';
import { stock, type Tuning } from './tuning';

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

/** Every tenth of an octave that a small speaker can play. */
const pitches = Array.from({ length: 66 }, (_, i) => 110 * 2 ** (i / 10));
/** Where two sounds differ most, in decibels. */
const apart = (a: Tone, b: Tone) =>
  Math.max(
    ...pitches.map((hz) => Math.abs(responseAt(filtersOf(minus(a, b)), hz))),
  );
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
    slug: 'a-kit',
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
  // Not every pair of plates is far apart, see vibration.spec.ts.
  it.each(['fr4', 'polycarbonate', 'pom', 'pp', 'brass'] as const)(
    'a plate of %s instead of aluminium',
    (plate) => {
      expect(
        apart(board({ plate }), board({ plate: 'aluminium' })),
      ).toBeGreaterThan(HEARD);
    },
  );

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

  const soft = MOUNTS.filter((mount) => !firmMounts.includes(mount));
  it.each(firmMounts.flatMap((one) => soft.map((other) => [one, other])))(
    'a case with a %s or a %s mount',
    (one, other) => {
      // Sleeves around the screws are close to screws.
      const least = other === 'isolated-top' ? HEARD / 2 : HEARD;
      expect(
        apart(board({}, { mount: one! }), board({}, { mount: other! })),
      ).toBeGreaterThan(least);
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
      // Smaller than the rest on purpose, see `plasticsOfSwitches`.
      expect(apart(tone, toneBetween(plain, plain))).toBeGreaterThan(
        HEARD * 0.75,
      );
    },
  );

  it('a switch that lands earlier', () => {
    const tone = toneBetween({ ...plain, travelMm: 3.4 }, plain);
    expect(responseAt(filtersOf(tone), 2700)).toBeGreaterThan(HEARD);
  });
});

it('gets a little deeper with every size', () => {
  const lows = LAYOUTS.map((layout) =>
    responseAt(filtersOf(board({}, { layout })), 150),
  );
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
  expect(change({ foam: 'none' })).toMatch(/brighter.*rings longer/);
  expect(change({ plate: 'pom' })).toMatch(/deeper.*stops sooner/);
  expect(change({ plate: 'aluminium' })).toBe('hardly changes');
});

describe('what rings', () => {
  const ringing = (
    plate: Board['specs']['plate'],
    foam: Tuning['foam'] = 'all',
    slug = 'rainy-75',
  ) => {
    const kit: Board = {
      slug,
      specs: {
        ...{ layout: '75', mount: 'gasket', caseMaterial: 'aluminium' },
        plate,
      },
      tuning: { ...stock, foam },
    };
    const rings = ringsIn(kit, toneOfBoard(kit));
    return { air: rings[0]!, metal: rings[3]! };
  };

  it('is lower in a wider case', () => {
    const { air: small } = ringing('fr4', 'all', 'qwertykeys-neo60-core');
    const { air: large } = ringing('fr4', 'all', 'keychron-q5-max');
    expect(small.hz).toBeGreaterThan(large.hz * 1.3);
    expect(large.hz).toBeGreaterThan(400);
  });

  it('is a metal plate more than a soft one, and higher', () => {
    const [steel, pom] = [ringing('steel').metal, ringing('pom').metal];
    expect(steel.gain).toBeGreaterThan(pom.gain + 3);
    expect(steel.hz).toBeGreaterThan(pom.hz * 1.2);
  });

  it('is kept back by foam', () => {
    const [full, empty] = [ringing('fr4'), ringing('fr4', 'none')];
    expect(empty.air.gain).toBeGreaterThan(full.air.gain + 6);
    expect(empty.metal.gain).toBeGreaterThan(full.metal.gain);
  });

  it('is gone where the recorded keyboard rings in the same way', () => {
    const kit: Board = {
      slug: 'rainy-75',
      specs: { layout: '75', mount: 'gasket', caseMaterial: 'aluminium' },
      tuning: stock,
    };
    const rings = ringsIn(kit, toneOfBoard(kit));
    expect(filtersBetween(minus(lubedTone, lubedTone), rings, rings)).toEqual(
      [],
    );
  });
});

/** How far two curves go up and down together: 1 is always, 0 is by chance. */
function together(a: number[], b: number[]) {
  const middle = (all: number[]) => all.reduce((x, y) => x + y) / all.length;
  const [x, y] = [a, b].map((all) => all.map((each) => each - middle(all)));
  const sum = (all: number[], by: number[]) =>
    all.reduce((total, each, i) => total + each * by[i]!, 0);
  return sum(x!, y!) / Math.sqrt(sum(x!, x!) * sum(y!, y!));
}

describe('what was measured', () => {
  const thirds = measured.thirds.slice(2, 20);
  const curve = (tone: Tone) =>
    thirds.map((hz) => {
      const around = [-0.12, 0, 0.12].map((by) =>
        responseAt(filtersOf(tone), hz * 2 ** by),
      );
      return around.reduce((sum, each) => sum + each, 0) / around.length;
    });
  const measuredCurve = (name: keyof typeof measured.changes) =>
    measured.changes[name][0]!.slice(2, 20);

  it('goes the same way as the model for foam', () => {
    const filled = minus(board({ foam: 'all' }), board({ foam: 'none' }));
    const change = curve(add(filled, lubedTone));
    expect(together(change, measuredCurve('foamAndLube'))).toBeGreaterThan(0.6);
  });

  it('has about as much less of the highs after grease as the model', () => {
    const highs = (all: number[]) =>
      all.slice(-3).reduce((sum, each) => sum + each, 0) / 3;
    const [own, real] = [curve(lubedTone), measuredCurve('lube')].map(highs);
    expect(real!).toBeLessThan(-2);
    expect(Math.abs(own! - real!)).toBeLessThan(2);
  });
});
