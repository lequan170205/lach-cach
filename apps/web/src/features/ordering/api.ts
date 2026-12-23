import 'server-only';
import {
  orderIdSchema,
  orderSchema,
  type FindOrder,
  type Order,
  type PlaceOrder,
} from '@shop/contracts';
import { api, ApiError } from '@/shared/api';

export const placeOrder = (
  order: PlaceOrder,
  idempotencyKey: string,
): Promise<Order> =>
  api(orderSchema, '/orders', {
    body: order,
    headers: { 'Idempotency-Key': idempotencyKey },
  });

export const cancelOrder = (id: string): Promise<Order> =>
  api(orderSchema, `/orders/${orderIdSchema.parse(id)}/cancel`, {
    method: 'POST',
  });

export async function getOrder(id: string): Promise<Order | null> {
  if (!orderIdSchema.safeParse(id).success) return null;
  try {
    return await api(orderSchema, `/orders/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** For buyers who lost the link. Does not tell which of the two was wrong. */
export async function findOrder(wanted: FindOrder): Promise<Order | null> {
  try {
    return await api(orderSchema, '/orders/find', { body: wanted });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
