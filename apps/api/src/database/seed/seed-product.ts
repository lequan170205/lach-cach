import type { Appearance } from '../../modules/catalog/domain/product.js';
import type {
  Layout,
  ProductSpecs,
} from '../../modules/catalog/domain/product-specs.js';

export interface SeedProduct {
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
  variants: Variant[];
}

type Variant = [
  sku: string,
  name: string,
  priceVnd: number,
  colours: Appearance,
  /** For switches, which come in boxes. */
  packSize?: number,
];

/**
 * For a kit: case, plate, knob. For a switch: bottom, top, stem. For keycaps:
 * letters, the keys around them, the keys that stand out.
 */
export const colours = (
  base: string,
  detail: string,
  accent: string,
): Appearance => ({
  base,
  detail,
  accent,
});

/** The same switch, however many come in a box. */
export const boxes = (
  sku: string,
  looks: Appearance,
  prices: Record<number, number>,
): Variant[] =>
  Object.entries(prices).map(([size, priceVnd]) => [
    `${sku}-${size}`,
    `Box of ${size}`,
    priceVnd,
    looks,
    Number(size),
  ]);

/** What a set without a number pad has the keys for. */
export const withoutNumberPad: Layout[] = ['60', '65', '75', 'tkl'];
export const allLayouts: Layout[] = [...withoutNumberPad, '96'];
