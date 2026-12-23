import { describe, expect, it } from 'vitest';
import { axisTicks, changeFrom, shortVnd } from './scale';

describe('axisTicks', () => {
  it.each([
    [9_300_000, [0, 2e6, 4e6, 6e6, 8e6, 10e6]],
    [12_000_000, [0, 2.5e6, 5e6, 7.5e6, 10e6, 12.5e6]],
    [1_000_000, [0, 2e5, 4e5, 6e5, 8e5, 1e6]],
  ])('covers %d in round steps', (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });

  it.each([1, 7, 380_000, 1_490_000, 99_999_999, 123_456_789])(
    'reaches %d in at most five steps',
    (max) => {
      const ticks = axisTicks(max);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(6);
    },
  );

  it('still has an axis when nothing was sold', () => {
    expect(axisTicks(0)).toEqual([0, 1]);
  });
});

describe('shortVnd', () => {
  it.each([
    [0, '0'],
    [500_000, '500.000'],
    [2_500_000, '2,5 tr'],
    [1_200_000_000, '1,2 tỷ'],
  ])('writes %d as %s', (amount, text) => {
    expect(shortVnd(amount)).toBe(text);
  });
});

describe('changeFrom', () => {
  it('has a sign', () => {
    expect(changeFrom(100, 112)).toBe('+12%');
    expect(changeFrom(100, 88)).toBe('-12%');
    expect(changeFrom(100, 100)).toBe('0%');
  });

  it('claims no growth from nothing', () => {
    expect(changeFrom(0, 100)).toBeNull();
  });
});
