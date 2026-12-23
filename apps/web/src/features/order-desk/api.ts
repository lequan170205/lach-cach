import 'server-only';
import {
  orderCountsSchema,
  orderIdSchema,
  orderPageSchema,
  orderSchema,
  type ListOrdersQuery,
  type Order,
  type RefundOrder,
} from '@shop/contracts';
import { adminApi } from '@/features/staff/session';
import { toQuery } from '@/shared/search-params';

export const ORDER_STEPS = ['ship', 'deliver', 'take-back', 'cancel'] as const;
export type OrderStep = (typeof ORDER_STEPS)[number];

export const listOrders = (query: ListOrdersQuery) =>
  adminApi(orderPageSchema, `/admin/orders${toQuery(query)}`);

export const countOrders = () =>
  adminApi(orderCountsSchema, '/admin/orders/counts');

export const advanceOrder = (id: string, step: OrderStep): Promise<Order> =>
  adminApi(orderSchema, `/admin/orders/${orderIdSchema.parse(id)}/${step}`, {
    method: 'POST',
  });

export const refundOrder = (id: string, refund: RefundOrder): Promise<Order> =>
  adminApi(orderSchema, `/admin/orders/${orderIdSchema.parse(id)}/refund`, {
    body: refund,
  });
