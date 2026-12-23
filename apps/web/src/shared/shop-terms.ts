import { formatVnd } from './format';

// The API decides what an order really costs, see `shipping-policy.ts` there.
const SHIPPING_FEE_VND = 30_000;
const FREE_SHIPPING_FROM_VND = 1_000_000;

// Promises made by people, which no code checks.
export const DELIVERY_DAYS = '2 đến 5 ngày làm việc';
export const RETURN_DAYS = 7;
export const WARRANTY_MONTHS = { kit: 12, switch: 6, keycap: 6 };

export const SHIPPING_TERMS = `Phí giao hàng ${formatVnd(SHIPPING_FEE_VND)}, miễn phí cho đơn từ ${formatVnd(FREE_SHIPPING_FROM_VND)}.`;

/** What a customer wants to know before they buy. */
export const shopTerms = [
  SHIPPING_TERMS,
  'Chuyển khoản qua mã QR hoặc trả tiền mặt khi nhận hàng.',
  'Đổi ý thì hủy đơn được cho tới lúc shop gửi hàng đi.',
];

export const supportPages = [
  { href: '/tra-cuu-don', label: 'Tra cứu đơn' },
  { href: '/giao-hang', label: 'Giao hàng' },
  { href: '/doi-tra', label: 'Đổi trả' },
  { href: '/bao-hanh', label: 'Bảo hành' },
  { href: '/lien-he', label: 'Liên hệ' },
];
