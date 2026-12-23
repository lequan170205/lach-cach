'use server';

import { refundOrderSchema } from '@shop/contracts';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { ApiError } from '@/shared/api';
import * as orderDesk from './api';

export interface OrderActionState {
  message?: string;
}

/** Someone else, or the buyer, was faster. */
const CHANGED =
  'This order was just changed somewhere else. The page now shows its latest state.';

export async function advanceOrder(
  orderId: string,
  _previous: OrderActionState,
  form: FormData,
): Promise<OrderActionState> {
  const step = z.enum(orderDesk.ORDER_STEPS).parse(form.get('step'));
  return refreshed(() => orderDesk.advanceOrder(orderId, step));
}

export async function refundOrder(
  orderId: string,
  _previous: OrderActionState,
  form: FormData,
): Promise<OrderActionState> {
  const refund = refundOrderSchema.safeParse({
    amountVnd: Number(form.get('amountVnd')),
    reference: form.get('reference'),
  });
  if (!refund.success) {
    return { message: 'Enter the transaction number, at least 3 characters.' };
  }
  return refreshed(() => orderDesk.refundOrder(orderId, refund.data));
}

/** Shows the current state of the order, whether or not the change worked. */
async function refreshed(
  change: () => Promise<unknown>,
): Promise<OrderActionState> {
  try {
    await change();
    return {};
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
    return { message: CHANGED };
  } finally {
    refresh();
  }
}
