import type { StartVnpay, VnpayDue } from '@shop/contracts';
import type { PayableOrders } from '../../ordering/application/payable-orders.js';
import type { VnpayGateway } from './vnpay-gateway.js';
import type { VnpayPayments } from './vnpay-payments.js';

export class StartVnpayPayment {
  constructor(
    private readonly orders: PayableOrders,
    private readonly payments: VnpayPayments,
    private readonly gateway: VnpayGateway,
  ) {}

  /** @returns null when there is nothing to pay. */
  async due(orderId: string): Promise<VnpayDue | null> {
    const order = await this.orders.find(orderId, 'vnpay');
    return (
      order && {
        amountDueVnd: order.amountDueVnd,
        expiresAt: order.expiresAt.toISOString(),
        isSandbox: this.gateway.isSandbox,
      }
    );
  }

  /** @returns the page to send the buyer to, or null when nothing is due. */
  async execute(
    orderId: string,
    { returnUrl, ipAddress }: StartVnpay,
  ): Promise<string | null> {
    const order = await this.orders.find(orderId, 'vnpay');
    if (!order) return null;

    const code = order.code.replace('-', '');
    // The code finds the order, and the rest tells apart several tries.
    const reference = code + crypto.randomUUID().slice(0, 8);
    const amountVnd = order.amountDueVnd;
    await this.payments.add({ reference, orderId, amountVnd });
    return this.gateway.pageFor({
      reference,
      amountVnd,
      description: `Lach Cach order ${code}`,
      returnUrl,
      ipAddress,
      startsAt: new Date(),
      expiresAt: order.expiresAt,
    });
  }
}
