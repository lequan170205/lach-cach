import { MOUNTS } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { seedProducts } from '../../../../api/src/database/seed/products';
import { settle } from '@/features/builder/build';
import { options } from '@/features/builder/catalogue.fixture';
import { detailsOf } from '@/features/builder/sound';
import { mountsOf } from '@/features/catalog/labels';
import { aboutMounts, firmMounts } from './mounts';

describe('mounts', () => {
  it('are listed from the firmest to the softest', () => {
    const give = MOUNTS.map((mount) => aboutMounts[mount].give);
    expect(give).toEqual(give.toSorted((a, b) => a - b));
    expect(MOUNTS.slice(0, firmMounts.length)).toEqual(firmMounts);
  });

  it('can all be bought, apart from the one that nobody sells', () => {
    const sold = new Set(
      seedProducts.flatMap(({ specs }) =>
        specs.kind === 'keyboard-kit' ? mountsOf(specs) : [],
      ),
    );
    expect(MOUNTS.filter((mount) => !sold.has(mount))).toEqual(['bottom']);
  });

  it('change what is heard in every kit that can have another one', () => {
    const effects = options['keyboard-kit'].flatMap(({ slug, boxes }) => {
      const build = settle(options, { 'keyboard-kit': boxes[0]!.sku });
      return detailsOf(build)
        .filter(({ id }) => id === 'mount')
        .flatMap(({ choices }) => choices.slice(1))
        .map(({ label, effect }) => `${slug}, ${label}: ${effect}`);
    });
    expect(effects.length).toBeGreaterThan(8);
    expect(effects.filter((each) => each.endsWith('hardly changes'))).toEqual(
      [],
    );
  });
});
