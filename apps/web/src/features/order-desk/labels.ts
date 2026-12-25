import type { OrderStatus, PaymentMethod } from '@shop/contracts';

export const statusLabels: Record<OrderStatus, string> = {
  'awaiting-payment': 'Awaiting payment',
  placed: 'To ship',
  shipping: 'In transit',
  delivered: 'Delivered',
  returned: 'Returned',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

export const paymentLabels: Record<PaymentMethod, string> = {
  'bank-transfer': 'Bank transfer',
  vnpay: 'VNPay',
  cod: 'Cash on delivery',
};
