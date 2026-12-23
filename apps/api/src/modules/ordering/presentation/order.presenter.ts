import type { Order as OrderView } from '@shop/contracts';
import type { Order } from '../domain/order.js';

export function presentOrder(order: Order): OrderView {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    placedAt: order.placedAt.toISOString(),
    paymentMethod: order.paymentMethod,
    expiresAt: order.expiresAt?.toISOString() ?? null,
    contact: order.contact,
    lines: order.lines.map(({ unitPrice, ...line }) => ({
      ...line,
      unitPriceVnd: unitPrice.amount,
      lineTotalVnd: unitPrice.times(line.quantity).amount,
    })),
    subtotalVnd: order.subtotal.amount,
    shippingVnd: order.shipping.amount,
    totalVnd: order.total.amount,
    receivedVnd: order.received.amount,
    refundedVnd: order.refunded.amount,
    refundDueVnd: order.refundDue.amount,
  };
}
