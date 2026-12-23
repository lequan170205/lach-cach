import { Money } from '../../../shared/domain/money.js';

const FLAT_FEE = Money.vnd(30_000);
const FREE_FROM = Money.vnd(1_000_000);

export function shippingFee(subtotal: Money): Money {
  return subtotal.isAtLeast(FREE_FROM) ? Money.vnd(0) : FLAT_FEE;
}
