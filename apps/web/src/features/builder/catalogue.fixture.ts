import type { Part, Stock } from '@shop/contracts';
import { seedProducts } from '../../../../api/src/database/seed/products';
import { toOptions } from './build';

/** What the shop really sells, for rules about real keyboards. */
export const parts: Part[] = seedProducts.map(
  ({ slug, name, brand, specs, variants }) => ({
    ...{ slug, name, brand, specs },
    variants: variants.map(([sku, title, priceVnd, appearance, pack = 1]) => ({
      ...{ sku, name: title, priceVnd, appearance, packSize: pack },
    })),
  }),
);
export const options = toOptions(parts);
export const plenty: Stock = Object.fromEntries(
  parts.flatMap(({ variants }) => variants.map(({ sku }) => [sku, 50])),
);
