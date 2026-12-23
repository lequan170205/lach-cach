import { MAX_LINE_QUANTITY } from '@shop/contracts';
import { TooManyAttemptsError } from '../../../shared/domain/domain-error.js';
import type { Order } from '../domain/order.js';
import type { OrderRepository } from './order.repository.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_PER_PHONE = 5;
/** Far more than the shop sells. Keeps a script from emptying it. */
const MAX_IN_TOTAL = 60;

/**
 * An order takes stock before anybody pays, so without limits one visitor
 * could take everything. Runs after the order is stored, in its transaction:
 * the order counts itself, and is gone again if this throws.
 */
export async function keepWithinLimits(
  orders: OrderRepository,
  { contact: { phone }, lines, placedAt }: Order,
): Promise<void> {
  await orders.lockPhone(phone);

  const ago = (time: number) => new Date(placedAt.getTime() - time);
  const { fromPhone, total } = await orders.countSince(ago(HOUR_MS), phone);
  if (fromPhone > MAX_PER_PHONE || total > MAX_IN_TOTAL) {
    throw new TooManyAttemptsError(
      'TOO_MANY_ORDERS',
      'Too many orders, try again later',
    );
  }

  // Or the limit for one order could be dodged by placing several.
  const held = await orders.countUnitsSince(ago(DAY_MS), phone);
  const skus = lines
    .map(({ sku }) => sku)
    .filter((sku) => (held.get(sku) ?? 0) > MAX_LINE_QUANTITY);
  if (skus.length > 0) {
    throw new TooManyAttemptsError(
      'TOO_MANY_UNITS',
      'Too many of the same product for one phone number',
      { skus },
    );
  }
}
