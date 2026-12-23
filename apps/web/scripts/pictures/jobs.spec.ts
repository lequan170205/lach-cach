import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seedProducts } from '../../../api/src/database/seed/products';
import { featuredPicks, purposes } from '@/features/builder/featured';
import {
  addressOf,
  pictureOf,
  pictureOfBuild,
  type Picture,
} from '@/features/catalog/art/pictures';
import manifest from '@/features/catalog/art/pictures.json';
import { jobs } from './jobs';

const fileOf = (address: string) =>
  join(import.meta.dirname, '../../public', address.replace(/\?.*/, ''));

describe('pictures', () => {
  const variants = seedProducts
    // Work gets a small drawing.
    .filter(({ specs }) => specs.kind !== 'service')
    .flatMap(({ slug, specs, variants }) =>
      variants.map(([sku, , , look]) => [sku, slug, specs, look] as const),
    );

  it.each(variants)('has one of %s', (_, slug, specs, appearance) => {
    const picture = pictureOf(slug, specs, appearance);
    expect(picture).not.toBeNull();
    expect(existsSync(fileOf(addressOf(picture!, 720)))).toBe(true);
  });

  it('shows none in the wrong colour', () => {
    const [, slug, specs, look] = variants[0]!;
    expect(pictureOf(slug, specs, { ...look, base: '#123456' })).toBeNull();
  });

  it('has one of every featured build', () => {
    for (const picks of [
      ...featuredPicks,
      ...purposes.map((each) => each.picks),
    ]) {
      expect(pictureOfBuild(Object.values(picks) as string[])).not.toBeNull();
    }
  });

  it('has every file', () => {
    const missing = jobs.flatMap(({ file, widths }) =>
      widths
        .map((width) => fileOf(`/pictures/${file}-${width}.webp`))
        .filter((path) => !existsSync(path)),
    );
    expect(missing).toEqual([]);
  });

  it('knows the version of every detail', () => {
    const products: Record<string, Record<string, Picture>> = manifest.products;
    const unknown = jobs.filter(
      ({ key: [slug, look], detail }) =>
        detail && !products[slug]?.[look!]?.details?.[detail],
    );
    expect(unknown).toEqual([]);
  });
});
