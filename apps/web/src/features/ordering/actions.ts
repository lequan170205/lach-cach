'use server';

import {
  contactSchema,
  findOrderSchema,
  keyReusedDetailsSchema,
  MAX_LINE_QUANTITY,
  PAYMENT_METHODS,
  type PaymentMethod,
} from '@shop/contracts';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { readCart, writeCart } from '@/features/cart/cart-cookie';
import { ApiError } from '@/shared/api';
import * as orderingApi from './api';

const fieldMessages = {
  recipient: 'Enter the name of the recipient.',
  phone: 'Enter a Vietnamese mobile number, for example 0912 345 678.',
  address:
    'Enter the full address: number, street, district, and province or city.',
  note: 'Keep the note under 500 characters.',
};

export type ContactField = keyof typeof fieldMessages;

export interface CheckoutState {
  /** Given back so that a failed submit does not empty the form. */
  values: Partial<Record<ContactField, string>>;
  paymentMethod: PaymentMethod;
  fieldErrors: Partial<Record<ContactField, string>>;
  message?: string;
  /** Set when this cart was already ordered. */
  existingOrderId?: string;
}

export async function checkout(
  _previous: CheckoutState,
  form: FormData,
): Promise<CheckoutState> {
  const values = Object.fromEntries(
    Object.keys(fieldMessages).map((field) => [
      field,
      String(form.get(field) ?? ''),
    ]),
  );

  const paymentMethod: PaymentMethod =
    PAYMENT_METHODS.find((method) => method === form.get('paymentMethod')) ??
    'bank-transfer';

  const contact = contactSchema.safeParse(values);
  if (!contact.success) {
    const invalid = new Set(contact.error.issues.map(({ path }) => path[0]));
    return {
      values,
      paymentMethod,
      fieldErrors: Object.fromEntries(
        Object.entries(fieldMessages).filter(([field]) => invalid.has(field)),
      ),
    };
  }

  const cart = await readCart();
  if (!cart) redirect('/cart');

  let orderId: string;
  try {
    const order = await orderingApi.placeOrder(
      {
        lines: cart.lines,
        contact: contact.data,
        paymentMethod,
        expectedTotalVnd: Number(form.get('expectedTotalVnd')),
      },
      cart.id,
    );
    orderId = order.id;
  } catch (error) {
    if (!(error instanceof ApiError) || !error.code) throw error;
    // Shows the current prices and stock next to the message.
    refresh();
    return { values, paymentMethod, fieldErrors: {}, ...explain(error) };
  }

  await writeCart([]);
  redirect(`/orders/${orderId}`);
}

function explain({
  code,
  details,
}: ApiError): Pick<CheckoutState, 'message' | 'existingOrderId'> {
  switch (code) {
    case 'OUT_OF_STOCK':
    case 'PRODUCT_DISCONTINUED':
      return {
        message:
          'Something sold out while you were filling in the form. No order was placed.',
      };
    case 'SERVICE_WITHOUT_KIT':
      return {
        message:
          'We can only build keyboards whose kit is in the same order. Remove the assembly from your cart, or add a kit.',
      };
    case 'PAYMENT_METHOD_NOT_OFFERED':
      return {
        message: 'This way to pay is not available now. Choose another one.',
      };
    case 'TOTAL_CHANGED':
      return {
        message:
          'The total has just changed. Check the new amount, then place the order again.',
      };
    case 'TOO_MANY_ORDERS':
      return {
        message:
          'There were too many orders in the last hour, from this phone number or in the whole shop. Try again in an hour.',
      };
    case 'TOO_MANY_UNITS':
      return {
        message: `One phone number can order ${MAX_LINE_QUANTITY} of the same product a day. Order fewer, or cancel an earlier order first.`,
      };
    case 'IDEMPOTENCY_KEY_REUSED':
      return {
        message: 'This cart was already ordered with different details.',
        existingOrderId:
          keyReusedDetailsSchema.safeParse(details).data?.orderId,
      };
    default:
      return {
        message: 'We could not place your order. Try again in a few minutes.',
      };
  }
}

export async function cancelOrder(id: string): Promise<void> {
  try {
    await orderingApi.cancelOrder(id);
  } catch (error) {
    // Already cancelled, say from another tab: the refreshed page shows it.
    if (!(error instanceof ApiError && error.status === 409)) throw error;
  }
  refresh();
}

export interface LookupState {
  code: string;
  phone: string;
  error?: string;
}

export async function lookUpOrder(
  _previous: LookupState,
  form: FormData,
): Promise<LookupState> {
  const typed = {
    code: String(form.get('code') ?? ''),
    phone: String(form.get('phone') ?? ''),
  };
  const wanted = findOrderSchema.safeParse(typed);
  const order = wanted.success
    ? await orderingApi.findOrder(wanted.data)
    : null;
  if (!order) {
    return {
      ...typed,
      error:
        'No order matches this code and phone number. The code has 8 characters after LC, and the phone number is the one you gave at checkout.',
    };
  }
  redirect(`/orders/${order.id}`);
}
