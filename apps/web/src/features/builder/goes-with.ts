import type { Part, ProductKind, ProductSpecs } from '@shop/contracts';
import { misfitOf } from './build';

const partners: Record<ProductKind, ProductKind[]> = {
  'keyboard-kit': ['keycap-set', 'switch'],
  switch: ['keyboard-kit'],
  'keycap-set': ['keyboard-kit'],
};

/** What can be put together with this, taking turns between the kinds. */
export function goesWith(
  specs: ProductSpecs,
  parts: Part[],
  count: number,
): Part[] {
  const groups = partners[specs.kind].map((kind) =>
    parts.filter((part) => part.specs.kind === kind && fits(specs, part.specs)),
  );
  return parts
    .flatMap((_, turn) => groups.map((group) => group[turn]))
    .filter((part) => part !== undefined)
    .slice(0, count);
}

function fits(one: ProductSpecs, other: ProductSpecs): boolean {
  if (one.kind === 'keyboard-kit' && other.kind !== 'keyboard-kit') {
    return misfitOf(one, other) === null;
  }
  if (other.kind === 'keyboard-kit' && one.kind !== 'keyboard-kit') {
    return misfitOf(other, one) === null;
  }
  return false;
}
