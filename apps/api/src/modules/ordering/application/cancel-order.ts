import type { Transactions } from '../../../shared/application/transactions.js';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import type { Order } from '../domain/order.js';
import type { OrderRepository } from './order.repository.js';

export class CancelOrder {
  constructor(
    private readonly transactions: Transactions,
    private readonly orders: OrderRepository,
    private readonly inventory: Inventory,
  ) {}

  execute(id: string): Promise<Order> {
    return this.transactions.run(async () => {
      // Locked, so that two cancellations cannot both put the stock back.
      const order = await this.orders.findForUpdate(id);
      if (!order) throw new NotFoundError('ORDER_NOT_FOUND', 'Order not found');

      order.cancel();
      await this.orders.update(order);
      await this.inventory.release(order.lines);
      return order;
    });
  }
}
