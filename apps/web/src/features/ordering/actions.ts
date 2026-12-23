'use server';

import {
  contactSchema,
  findOrderSchema,
  keyReusedDetailsSchema,
  type PaymentMethod,
} from '@shop/contracts';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { readCart, writeCart } from '@/features/cart/cart-cookie';
import { ApiError } from '@/shared/api';
import * as orderingApi from './api';

const fieldMessages = {
  recipient: 'Nhập tên người nhận.',
  phone: 'Nhập số di động Việt Nam, ví dụ 0912 345 678.',
  address: 'Nhập địa chỉ đầy đủ: số nhà, đường, quận, tỉnh hoặc thành phố.',
  note: 'Ghi chú dài tối đa 500 ký tự.',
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
    form.get('paymentMethod') === 'cod' ? 'cod' : 'bank-transfer';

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
  if (!cart) redirect('/gio-hang');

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
  redirect(`/don-hang/${orderId}`);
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
          'Có món vừa hết hàng trong lúc bạn điền thông tin. Chưa có đơn nào được tạo.',
      };
    case 'TOTAL_CHANGED':
      return {
        message:
          'Tổng tiền vừa thay đổi. Xem lại số tiền mới rồi đặt hàng lần nữa.',
      };
    case 'IDEMPOTENCY_KEY_REUSED':
      return {
        message: 'Giỏ hàng này đã được đặt trước đó với thông tin khác.',
        existingOrderId:
          keyReusedDetailsSchema.safeParse(details).data?.orderId,
      };
    default:
      return { message: 'Chưa đặt được hàng. Thử lại sau ít phút.' };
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
        'Không có đơn nào khớp với mã và số điện thoại này. Mã đơn gồm 8 ký tự sau chữ LC, số điện thoại là số bạn đã ghi khi đặt.',
    };
  }
  redirect(`/don-hang/${order.id}`);
}
