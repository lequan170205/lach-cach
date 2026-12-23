import { describe, expect, it } from 'vitest';
import { cheapestBoxes, type Box } from './boxes';

const small = { sku: 'S', pieces: 35, priceVnd: 245_000, limit: 10 };
const large = { sku: 'L', pieces: 70, priceVnd: 469_000, limit: 10 };

const plan = (needed: number, boxes: Box[]) =>
  Object.fromEntries(cheapestBoxes(needed, boxes) ?? [['none', 0]]);

describe('cheapestBoxes', () => {
  it.each([
    [35, { S: 1 }],
    [61, { L: 1 }],
    [70, { L: 1 }],
    [82, { S: 1, L: 1 }],
    [106, { L: 2 }],
  ])('covers %d switches', (needed, expected) => {
    expect(plan(needed, [small, large])).toEqual(expected);
  });

  it('does not fall for the lowest price per piece', () => {
    const bulk = { sku: 'BULK', pieces: 500, priceVnd: 1_000_000, limit: 1 };
    expect(plan(40, [small, bulk])).toEqual({ S: 2 });
  });

  it('works around boxes that are nearly sold out', () => {
    expect(plan(82, [small, { ...large, limit: 0 }])).toEqual({ S: 3 });
    expect(plan(82, [{ ...small, limit: 0 }, large])).toEqual({ L: 2 });
    expect(plan(82, [{ ...small, limit: 1 }, large])).toEqual({ S: 1, L: 1 });
  });

  it('says so when there are not enough', () => {
    expect(cheapestBoxes(82, [{ ...small, limit: 2 }])).toBeNull();
    expect(cheapestBoxes(82, [])).toBeNull();
  });

  it('prefers fewer boxes at the same price', () => {
    const twice = { ...large, priceVnd: 2 * small.priceVnd };
    expect(plan(70, [small, twice])).toEqual({ L: 1 });
  });

  it('is never beaten by trying every combination', () => {
    // A fixed sequence, so that a failure can be repeated.
    let state = 42;
    const random = (from: number, to: number) => {
      state = (state * 1_103_515_245 + 12_345) % 2 ** 31;
      return from + (state % (to - from + 1));
    };

    for (let round = 0; round < 300; round++) {
      const needed = random(1, 90);
      const boxes = ['A', 'B', 'C'].map((sku) => ({
        sku,
        pieces: random(1, 70),
        priceVnd: random(1, 50),
        limit: random(0, 5),
      }));
      const costOf = (counts: number[]) =>
        counts.reduce((sum, count, i) => sum + count * boxes[i]!.priceVnd, 0);

      let cheapest = Infinity;
      for (let a = 0; a <= boxes[0]!.limit; a++)
        for (let b = 0; b <= boxes[1]!.limit; b++)
          for (let c = 0; c <= boxes[2]!.limit; c++) {
            const counts = [a, b, c];
            const pieces = counts.reduce(
              (sum, count, i) => sum + count * boxes[i]!.pieces,
              0,
            );
            if (pieces >= needed) cheapest = Math.min(cheapest, costOf(counts));
          }

      const found = cheapestBoxes(needed, boxes);
      const cost = found
        ? costOf(boxes.map(({ sku }) => found.get(sku) ?? 0))
        : Infinity;
      expect(cost).toBe(cheapest);
    }
  });
});
