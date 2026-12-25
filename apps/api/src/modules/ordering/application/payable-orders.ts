import type { Transactions } from '../../../shared/application/transactions.js';
import { Money } from '../../../shared/domain/money.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import { OutOfStockError } from '../../inventory/application/out-of-stock.error.js';
import type { Order, PaymentMethod } from '../domain/order.js';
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

  /** @returns null unless the order exists and still waits for money this way. */
  async find(id: string, method: PaymentMethod): Promise<PayableOrder | null> {
    const order = await this.orders.findById(id);
    if (order?.status !== 'awaiting-payment' || !order.expiresAt) return null;
    if (order.paymentMethod !== method) return null;
    return {
      code: order.code,
      amountDueVnd: order.total.minus(order.received).amount,
      expiresAt: order.expiresAt,
    };
  }

  /**
   * Credits money to the order whose code is somewhere in the message.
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
