import { formatVnd } from './format';

// The API decides what an order really costs, see `shipping-policy.ts` there.
const SHIPPING_FEE_VND = 30_000;
const FREE_SHIPPING_FROM_VND = 1_000_000;

/** What a customer wants to know before they buy. */
export const shopTerms = [
  `Phí giao hàng ${formatVnd(SHIPPING_FEE_VND)}, miễn phí cho đơn từ ${formatVnd(FREE_SHIPPING_FROM_VND)}.`,
  'Chuyển khoản qua mã QR hoặc trả tiền mặt khi nhận hàng.',
  'Đổi ý thì hủy đơn được cho tới lúc shop gửi hàng đi.',
];
