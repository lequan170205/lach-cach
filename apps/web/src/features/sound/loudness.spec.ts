import { describe, expect, it } from 'vitest';
import { options } from '@/features/builder/catalogue.fixture';
import { loudnessOf } from './loudness';
import { setupOf } from './setup';
import { stock, type Tuning } from './tuning';

const productsOf = <Kind extends 'keyboard-kit' | 'switch'>(kind: Kind) => [
  ...new Map(options[kind].map((each) => [each.slug, each])).values(),
];
const kits = productsOf('keyboard-kit');
const switches = productsOf('switch');

const heard = (
  kit: (typeof kits)[number],
  own: (typeof switches)[number],
  tuning?: Tuning,
) => {
  const setup = setupOf({ kit, switches: own, tuning });
  return loudnessOf(setup) + setup.gain;
};
const rainy = kits.find(({ slug }) => slug === 'rainy-75')!;
const red = switches.find(({ slug }) => slug === 'cherry-mx-red')!;

describe('the loudness of a build', () => {
  it('does not make one part seem better than another', () => {
    const levels = kits.flatMap((kit) =>
      switches
        .filter(({ specs }) => !specs.silent)
        .map((own) => heard(kit, own)),
    );
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(5);
  });

  it('leaves silent switches much quieter', () => {
    const silent = switches.filter(({ specs }) => specs.silent);
    expect(silent.length).toBeGreaterThan(0);
    for (const own of silent) {
      const difference = heard(rainy, red) - heard(rainy, own);
      expect(difference, own.slug).toBeGreaterThan(5);
    }
  });

  it('still tells an empty case from a full one', () => {
    const empty = heard(rainy, red, { ...stock, foam: 'none' });
    expect(empty).toBeGreaterThan(heard(rainy, red));
  });
});
