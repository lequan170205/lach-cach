import type { Transactions } from '../../../shared/application/transactions.js';
import { Money } from '../../../shared/domain/money.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import { OutOfStockError } from '../../inventory/application/out-of-stock.error.js';
import type { Order } from '../domain/order.js';
import { findOrderCode } from '../domain/order-code.js';
import type { OrderRepository } from './order.repository.js';

export interface PayableOrder {
  code: string;
  amountDueVnd: number;
  expiresAt: Date;
}

/** All that the payment module may know about, and do to, an order. */
export class PayableOrders {
  constructor(
    private readonly transactions: Transactions,
    private readonly orders: OrderRepository,
    private readonly inventory: Inventory,
  ) {}

  /** @returns null unless the order exists and still waits for money. */
  async find(id: string): Promise<PayableOrder | null> {
    const order = await this.orders.findById(id);
    if (order?.status !== 'awaiting-payment' || !order.expiresAt) return null;
    return {
      code: order.code,
      amountDueVnd: order.total.minus(order.received).amount,
      expiresAt: order.expiresAt,
    };
  }

  /** Whether the message has something in it that looks like an order code. */
  isMeantForOrder(message: string): boolean {
    return findOrderCode(message) !== null;
  }

  /**
   * Credits money to the order named in the transfer message.
   * @returns the code of that order, or null if there is none.
   */
  async receive(message: string, amountVnd: number): Promise<string | null> {
    const code = findOrderCode(message);
    if (!code) return null;

    return this.transactions.run(async () => {
      const order = await this.orders.findByCodeForUpdate(code);
      if (!order) return null;

      order.receive(Money.vnd(amountVnd));
      if (order.canBeReinstated) await this.tryToReinstate(order);
      await this.orders.update(order);
      return code;
    });
  }

  /**
   * Better to deliver late than to refund, as long as nobody else has bought
   * the goods meanwhile. Otherwise the order stays expired and owes a refund.
   */
  private async tryToReinstate(order: Order): Promise<void> {
    try {
      await this.inventory.reserve(order.lines);
    } catch (error) {
      if (error instanceof OutOfStockError) return;
      throw error;
    }
    order.reinstate();
  }
}
