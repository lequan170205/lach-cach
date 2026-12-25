import type { PaymentMethod } from '../domain/order.js';

/** The ways to pay that the shop is set up for. */
export type OfferedPaymentMethods = readonly PaymentMethod[];

export const OFFERED_PAYMENT_METHODS = Symbol('OFFERED_PAYMENT_METHODS');
