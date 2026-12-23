import { Money } from './money.js';

describe('Money', () => {
  it('holds a whole number of dong', () => {
    expect(Money.vnd(1_290_000).amount).toBe(1_290_000);
  });

  it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
    'rejects %s',
    (amount) => {
      expect(() => Money.vnd(amount)).toThrow('non-negative whole number');
    },
  );

  it('compares by value', () => {
    expect(Money.vnd(500).equals(Money.vnd(500))).toBe(true);
    expect(Money.vnd(500).equals(Money.vnd(501))).toBe(false);
  });

  it('adds and multiplies into new amounts', () => {
    const price = Money.vnd(175_000);

    expect(price.times(2).plus(Money.vnd(30_000)).amount).toBe(380_000);
    expect(price.amount).toBe(175_000);
  });
});
