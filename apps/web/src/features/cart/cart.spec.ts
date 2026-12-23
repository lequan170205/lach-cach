import { MAX_CART_LINES, MAX_LINE_QUANTITY } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { addLines, countUnits, setQuantity } from './cart';

const lines = [
  { sku: 'A', quantity: 1 },
  { sku: 'B', quantity: 2 },
];

describe('addLines', () => {
  const one = (sku: string, quantity = 1) => ({ sku, quantity });

  it('adds new lines after the ones already there', () => {
    expect(addLines(lines, [one('C'), one('D', 3)])).toEqual([
      ...lines,
      one('C'),
      one('D', 3),
    ]);
  });

  it('adds to the line that already holds the SKU', () => {
    expect(addLines(lines, [one('B')])).toEqual([lines[0], one('B', 3)]);
  });

  it('refuses to go over the limits the API enforces', () => {
    const fullLine = [one('A', MAX_LINE_QUANTITY)];
    const fullCart = Array.from({ length: MAX_CART_LINES }, (_, i) =>
      one(`S${i}`),
    );

    expect(addLines(fullLine, [one('A')])).toBeNull();
    expect(addLines(fullCart, [one('A')])).toBeNull();
  });

  it('adds all of it or nothing', () => {
    expect(addLines(lines, [one('C'), one('B', MAX_LINE_QUANTITY)])).toBeNull();
  });
});

describe('setQuantity', () => {
  it.each([0, -3])('removes the line for a quantity of %i', (quantity) => {
    expect(setQuantity(lines, 'A', quantity)).toEqual([lines[1]]);
  });

  it('caps the quantity', () => {
    expect(setQuantity(lines, 'A', 999)[0]?.quantity).toBe(MAX_LINE_QUANTITY);
  });
});

it('counts units, not lines', () => {
  expect(countUnits(lines)).toBe(3);
});
