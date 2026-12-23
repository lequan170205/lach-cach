import 'server-only';
import {
  paymentInstructionsSchema,
  type PaymentInstructions,
  type SimulateTransfer,
} from '@shop/contracts';
import { z } from 'zod';
import { api, ApiError } from '@/shared/api';

/** @returns null when the order awaits no payment, for instance because it just arrived. */
export async function getPaymentInstructions(
  orderId: string,
): Promise<PaymentInstructions | null> {
  try {
    return await api(paymentInstructionsSchema, `/orders/${orderId}/payment`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const simulateTransfer = (transfer: SimulateTransfer) =>
  api(z.undefined(), '/sandbox-bank/transfers', { body: transfer });
