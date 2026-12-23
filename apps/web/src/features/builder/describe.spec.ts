import type { ProductVariant } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { boxesText } from './describe';

const box = (packSize: number, quantity: number) => ({
  variant: { packSize } as ProductVariant,
  quantity,
});
const purchase = (...boxes: ReturnType<typeof box>[]) => ({
  boxes,
  totalVnd: 0,
  isAvailable: true,
});

describe('boxesText', () => {
  it('names every size and how many switches are left over', () => {
    expect(boxesText(purchase(box(35, 1), box(70, 1)), 82)).toBe(
      '1 hộp 35 chiếc và 1 hộp 70 chiếc, dư 23 chiếc',
    );
  });

  it('does not mention nothing', () => {
    expect(boxesText(purchase(box(70, 1)), 70)).toBe('1 hộp 70 chiếc');
  });
});
