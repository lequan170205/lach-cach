import { NotFoundError } from '../../../shared/domain/domain-error.js';
import { findOrderCode } from '../domain/order-code.js';
import type { Order } from '../domain/order.js';
import type { OrderRepository } from './order.repository.js';

/** For buyers who lost the link to their order. */
export class FindOrder {
  constructor(private readonly orders: OrderRepository) {}

  async execute(typedCode: string, phone: string): Promise<Order> {
    // People leave out the prefix, which every code has.
    const code = findOrderCode(typedCode) ?? findOrderCode(`LC${typedCode}`);
    const order = code && (await this.orders.findByCode(code));
    if (!order || order.contact.phone !== phone) {
      // Does not say which of the two was wrong.
      throw new NotFoundError('ORDER_NOT_FOUND', 'Order not found');
    }
    return order;
  }
}
