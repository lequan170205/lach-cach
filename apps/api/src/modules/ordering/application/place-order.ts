import type { CartLine } from '@shop/contracts';
import type { Transactions } from '../../../shared/application/transactions.js';
import { ConflictError } from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import type { ProductCatalog } from '../../catalog/application/product-catalog.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import {
  type Contact,
  Order,
  type OrderLine,
  type PaymentMethod,
} from '../domain/order.js';
import { newOrderCode } from '../domain/order-code.js';
import { checkServices } from './check-services.js';
import { keepWithinLimits } from './order-limits.js';
import type { OfferedPaymentMethods } from './offered-payment-methods.js';
import type { OrderRepository } from './order.repository.js';

export interface PlaceOrderCommand {
  /** Chosen by the client, once per checkout. Retries reuse it. */
  idempotencyKey: string;
  lines: CartLine[];
  contact: Contact;
  paymentMethod: PaymentMethod;
  /** The total the buyer agreed to. */
  expectedTotalVnd: number;
}

export class PlaceOrder {
  constructor(
    private readonly transactions: Transactions,
    private readonly orders: OrderRepository,
    private readonly catalog: ProductCatalog,
    private readonly inventory: Inventory,
    private readonly offered: OfferedPaymentMethods,
  ) {}

  async execute(command: PlaceOrderCommand): Promise<Order> {
    // Before anything else: a retry must get its order back even if the price
    // has changed or the last unit is gone, possibly to that very order.
    const earlier = await this.findEarlier(command);
    if (earlier) return earlier;

    if (!this.offered.includes(command.paymentMethod)) {
      throw new ConflictError(
        'PAYMENT_METHOD_NOT_OFFERED',
        'The shop does not take this kind of payment now',
      );
    }

    const order = Order.place({
      id: crypto.randomUUID(),
      code: newOrderCode(),
      placedAt: new Date(),
      contact: command.contact,
      paymentMethod: command.paymentMethod,
      lines: await this.priceLines(command.lines),
    });

    if (!order.total.equals(Money.vnd(command.expectedTotalVnd))) {
      throw new ConflictError(
        'TOTAL_CHANGED',
        'The total is no longer what the buyer saw',
        { totalVnd: order.total.amount },
      );
    }

    const isNew = await this.transactions.run(async () => {
      // The order goes first: if the same request is being handled twice, the
      // second one stops here and never touches the stock.
      if (!(await this.orders.add(order, command.idempotencyKey))) return false;
      await keepWithinLimits(this.orders, order);
      await this.inventory.reserve(order.lines);
      return true;
    });
    if (isNew) return order;

    const winner = await this.findEarlier(command);
    if (!winner) throw new Error('Order vanished after its key was taken');
    return winner;
  }

  private async findEarlier(command: PlaceOrderCommand): Promise<Order | null> {
    const order = await this.orders.findByIdempotencyKey(
      command.idempotencyKey,
    );
    if (
      order &&
      !order.isFor(command.lines, command.contact, command.paymentMethod)
    ) {
      throw new ConflictError(
        'IDEMPOTENCY_KEY_REUSED',
        'This key already belongs to a different order',
        { orderId: order.id },
      );
    }
    return order;
  }

  private async priceLines(lines: CartLine[]): Promise<OrderLine[]> {
    const variants = await this.catalog.findVariants(
      lines.map((line) => line.sku),
    );
    const missing = lines.filter((line) => !variants.has(line.sku));
    if (missing.length > 0) {
      throw new ConflictError(
        'PRODUCT_DISCONTINUED',
        'Some products are no longer sold',
        { skus: missing.map((line) => line.sku) },
      );
    }
    checkServices(lines, variants);
    return lines.map(({ sku, quantity }) => {
      const variant = variants.get(sku)!;
      return {
        sku,
        quantity,
        productName: variant.productName,
        variantName: variant.variantName,
        unitPrice: Money.vnd(variant.priceVnd),
      };
    });
  }
}
