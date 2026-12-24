import { MOUNTS } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { seedProducts } from '../../../../api/src/database/seed/products';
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
});
