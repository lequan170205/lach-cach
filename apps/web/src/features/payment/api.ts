import 'server-only';
import {
  offeredMethodsSchema,
  paymentInstructionsSchema,
  vnpayDueSchema,
  vnpayOutcomeSchema,
  vnpayPageSchema,
  type PaymentInstructions,
  type PaymentMethod,
  type SimulateTransfer,
  type StartVnpay,
  type VnpayDue,
  type VnpayOutcome,
} from '@shop/contracts';
import { z } from 'zod';
import { api, ApiError } from '@/shared/api';

/** The ways to pay that the shop is set up for. */
export const listPaymentMethods = (): Promise<PaymentMethod[]> =>
  api(offeredMethodsSchema, '/payment-methods');

/** @returns null when the order awaits no payment, for instance because it just arrived. */
export async function getPaymentInstructions(
  orderId: string,
): Promise<PaymentInstructions | null> {
  return unlessNothingIsDue(
    api(paymentInstructionsSchema, `/orders/${orderId}/payment`),
  );
}

/** The same for orders that are paid at VNPay. */
export const getVnpayDue = (orderId: string): Promise<VnpayDue | null> =>
  unlessNothingIsDue(api(vnpayDueSchema, `/orders/${orderId}/vnpay`));

/** @returns the page where the buyer pays, or null when nothing is due. */
export async function startVnpayPayment(
  orderId: string,
  buyer: StartVnpay,
): Promise<string | null> {
  const page = await unlessNothingIsDue(
    api(vnpayPageSchema, `/orders/${orderId}/vnpay`, { body: buyer }),
  );
  return page && page.url;
}

/** @returns null for anything that VNPay did not sign. */
export async function reportVnpayReturn(
  parameters: Record<string, string>,
): Promise<VnpayOutcome | null> {
  try {
    return await api(vnpayOutcomeSchema, '/vnpay/returns', {
      body: parameters,
    });
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

async function unlessNothingIsDue<T>(due: Promise<T>): Promise<T | null> {
  try {
    return await due;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const simulateTransfer = (transfer: SimulateTransfer) =>
  api(z.undefined(), '/sandbox-bank/transfers', { body: transfer });
