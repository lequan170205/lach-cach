import { layoutLabels } from '@/features/catalog/labels';
import { formatCount } from '@/shared/format';
import type { AnyOption, Build, Misfit, Purchase, SpecsOf } from './build';

export const nameOf = ({ productName, variantName }: AnyOption): string =>
  variantName ? `${productName}, ${variantName}` : productName;

export const misfitText = (
  reason: Misfit,
  kit: SpecsOf<'keyboard-kit'>,
): string =>
  reason === 'too-many-pins'
    ? `This kit only takes ${kit.switchPins}-pin switches`
    : `Not enough keys for a ${layoutLabels[kit.layout]} layout`;

/** For example "2 boxes of 35 and 1 box of 70, 3 spare". */
export function boxesText({ boxes }: Purchase, needed: number): string {
  const bought = listOf(
    boxes.map(
      ({ variant, quantity }) =>
        `${formatCount(quantity, 'box', 'boxes')} of ${variant.packSize}`,
    ),
  );
  const spare =
    boxes.reduce(
      (sum, { variant, quantity }) => sum + variant.packSize * quantity,
      0,
    ) - needed;
  return spare > 0 ? `${bought}, ${spare} spare` : bought;
}

const list = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** For example "a kit, switches and keycaps". */
export const listOf = (items: string[]): string => list.format(items);

/** @returns null for an empty build. */
export function titleOf({ kit, switches, keycaps }: Build): string | null {
  const names = [kit, switches, keycaps]
    .filter((option) => option !== null)
    .map(({ productName }) => productName);
  return names.length > 0 ? names.join(' + ') : null;
}
