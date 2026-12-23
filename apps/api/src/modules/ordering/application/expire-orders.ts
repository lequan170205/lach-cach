import type { Transactions } from '../../../shared/application/transactions.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import type { OrderRepository } from './order.repository.js';

/** Puts the stock of unpaid orders back on sale once their time is up. */
export class ExpireOrders {
  constructor(
    private readonly transactions: Transactions,
    private readonly orders: OrderRepository,
    private readonly inventory: Inventory,
  ) {}

  /** @returns how many orders expired. */
  async execute(now = new Date()): Promise<number> {
    let expired = 0;
    while (await this.expireNext(now)) expired += 1;
    return expired;
  }

  /** One transaction per order, so that no lock is held for long. */
  private expireNext(now: Date): Promise<boolean> {
    return this.transactions.run(async () => {
      const order = await this.orders.findOverdueForUpdate(now);
      if (!order) return false;

      order.expire(now);
      await this.orders.update(order);
      await this.inventory.release(order.lines);
      return true;
    });
  }
}
