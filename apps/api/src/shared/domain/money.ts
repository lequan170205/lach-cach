import { DomainError } from './domain-error.js';

/** An amount in Vietnamese dong. VND has no minor unit, so it is a whole number. */
export class Money {
  private constructor(readonly amount: number) {}

  static vnd(amount: number): Money {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new DomainError(
        'INVALID_MONEY',
        `Amount must be a non-negative whole number of VND, got ${amount}`,
      );
    }
    return new Money(amount);
  }

  plus(other: Money): Money {
    return Money.vnd(this.amount + other.amount);
  }

  /** @throws if the result would be negative. */
  minus(other: Money): Money {
    return Money.vnd(this.amount - other.amount);
  }

  times(quantity: number): Money {
    return Money.vnd(this.amount * quantity);
  }

  isAtLeast(other: Money): boolean {
    return this.amount >= other.amount;
  }

  equals(other: Money): boolean {
    return this.amount === other.amount;
  }
}
