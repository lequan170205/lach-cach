import type { OrderStatus, PaymentMethod } from '@shop/contracts';

export const statusLabels: Record<OrderStatus, string> = {
  'awaiting-payment': 'Chờ thanh toán',
  placed: 'Chờ giao',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  returned: 'Bị trả về',
  expired: 'Hết hạn',
  cancelled: 'Đã hủy',
};

export const paymentLabels: Record<PaymentMethod, string> = {
  'bank-transfer': 'Chuyển khoản',
  cod: 'Tiền mặt khi nhận',
};
