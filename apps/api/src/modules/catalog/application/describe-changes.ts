import type { ProductChange } from '@shop/contracts';
import type { ProductSnapshot } from '../domain/product.js';

/** What to write in the audit log about an edit. */
export function describeChanges(
  before: ProductSnapshot,
  after: ProductSnapshot,
): ProductChange[] {
  const changes: ProductChange[] = [];

  for (const field of ['name', 'brand', 'slug', 'status'] as const) {
    if (before[field] !== after[field]) {
      changes.push({ field, from: before[field], to: after[field] });
    }
  }
  if (before.description !== after.description) {
    changes.push({ field: 'description' });
  }
  if (!isSame(before.specs, after.specs)) changes.push({ field: 'specs' });

  const old = new Map(before.variants.map((variant) => [variant.sku, variant]));
  for (const variant of after.variants) {
    const { sku, name, price, packSize, appearance } = variant;
    const previous = old.get(sku);
    old.delete(sku);
    if (!previous) {
      changes.push({ field: 'variant', sku, to: name });
      continue;
    }
    if (previous.name !== name) {
      changes.push({
        field: 'variantName',
        sku,
        from: previous.name,
        to: name,
      });
    }
    if (!previous.price.equals(price)) {
      changes.push({
        field: 'price',
        sku,
        from: previous.price.amount,
        to: price.amount,
      });
    }
    if (previous.packSize !== packSize) {
      changes.push({
        field: 'packSize',
        sku,
        from: previous.packSize,
        to: packSize,
      });
    }
    if (!isSame(previous.appearance, appearance)) {
      changes.push({ field: 'appearance', sku });
    }
  }
  for (const { sku, name } of old.values()) {
    changes.push({ field: 'variant', sku, from: name });
  }

  const order = (variants: ProductSnapshot['variants']) =>
    variants.map(({ sku }) => sku).join();
  if (
    changes.length === 0 &&
    order(before.variants) !== order(after.variants)
  ) {
    changes.push({ field: 'variantOrder' });
  }
  return changes;
}

/** Compares plain data, whatever order the keys are in. */
function isSame(a: object, b: object): boolean {
  const normalise = (value: object) =>
    JSON.stringify(Object.entries(value).sort(([x], [y]) => (x < y ? -1 : 1)));
  return normalise(a) === normalise(b);
}
