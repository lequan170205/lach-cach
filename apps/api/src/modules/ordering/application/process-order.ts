import type { AuditAction, RefundOrder } from '@shop/contracts';
import type { Staff } from '../../../shared/application/staff-authenticator.js';
import type { Transactions } from '../../../shared/application/transactions.js';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import type { AuditLog } from '../../audit/application/audit-log.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import type { Order } from '../domain/order.js';
import type { CancelOrder } from './cancel-order.js';
import type { OrderRepository } from './order.repository.js';

/** What the people in the shop do with an order. Every step is logged. */
export class ProcessOrder {
  constructor(
    private readonly transactions: Transactions,
    private readonly orders: OrderRepository,
    private readonly inventory: Inventory,
    private readonly cancelOrder: CancelOrder,
    private readonly audit: AuditLog,
  ) {}

  ship(id: string, staff: Staff): Promise<Order> {
    return this.change(id, staff, 'order.shipped', (order) => order.ship());
  }

  deliver(id: string, staff: Staff): Promise<Order> {
    return this.change(id, staff, 'order.delivered', (order) =>
      order.deliver(),
    );
  }

  takeBack(id: string, staff: Staff): Promise<Order> {
    return this.change(id, staff, 'order.returned', async (order) => {
      order.takeBack();
      await this.inventory.release(order.lines);
    });
  }

  refund(
    id: string,
    { amountVnd, reference }: RefundOrder,
    staff: Staff,
  ): Promise<Order> {
    return this.change(
      id,
      staff,
      'order.refunded',
      (order) => order.refund(Money.vnd(amountVnd)),
      { amountVnd, reference },
    );
  }

  /** The same cancellation as the buyer's, with a log entry. */
  cancel(id: string, staff: Staff): Promise<Order> {
    return this.transactions.run(async () => {
      const order = await this.cancelOrder.execute(id);
      await this.audit.record({
        staff,
        action: 'order.cancelled',
        subject: order.code,
      });
      return order;
    });
  }

  private change(
    id: string,
    staff: Staff,
    action: AuditAction,
    apply: (order: Order) => void | Promise<void>,
    details?: Record<string, unknown>,
  ): Promise<Order> {
    return this.transactions.run(async () => {
      const order = await this.orders.findForUpdate(id);
      if (!order) throw new NotFoundError('ORDER_NOT_FOUND', 'Order not found');

      await apply(order);
      await this.orders.update(order);
      await this.audit.record({ staff, action, subject: order.code, details });
      return order;
    });
  }
}
