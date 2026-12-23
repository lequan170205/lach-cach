import { layoutLabels } from '@/features/catalog/labels';
import type { AnyOption, Build, Misfit, Purchase, SpecsOf } from './build';

export const nameOf = ({ productName, variantName }: AnyOption): string =>
  variantName ? `${productName}, ${variantName}` : productName;

export const misfitText = (
  reason: Misfit,
  kit: SpecsOf<'keyboard-kit'>,
): string =>
  reason === 'too-many-pins'
    ? `Kit này chỉ nhận switch ${kit.switchPins} chân`
    : `Không đủ phím cho layout ${layoutLabels[kit.layout]}`;

/** For example "2 hộp 35 chiếc và 1 hộp 70 chiếc, dư 3 chiếc". */
export function boxesText({ boxes }: Purchase, needed: number): string {
  const bought = listOf(
    boxes.map(
      ({ variant, quantity }) => `${quantity} hộp ${variant.packSize} chiếc`,
    ),
  );
  const spare =
    boxes.reduce(
      (sum, { variant, quantity }) => sum + variant.packSize * quantity,
      0,
    ) - needed;
  return spare > 0 ? `${bought}, dư ${spare} chiếc` : bought;
}

const list = new Intl.ListFormat('vi', { type: 'conjunction' });

/** For example "kit, switch và keycap". */
export const listOf = (items: string[]): string => list.format(items);

/** @returns null for an empty build. */
export function titleOf({ kit, switches, keycaps }: Build): string | null {
  const names = [kit, switches, keycaps]
    .filter((option) => option !== null)
    .map(({ productName }) => productName);
  return names.length > 0 ? names.join(' + ') : null;
}
