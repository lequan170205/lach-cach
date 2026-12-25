import { formatVnd } from './format';

// The API decides what an order really costs, see `shipping-policy.ts` there.
const SHIPPING_FEE_VND = 30_000;
const FREE_SHIPPING_FROM_VND = 1_000_000;

// Promises made by people, which no code checks.
export const DELIVERY_DAYS = '2 to 5 working days';
export const RETURN_DAYS = 7;
/** On top of the delivery. */
export const ASSEMBLY_DAYS = '2 working days';
export const WARRANTY_MONTHS = { kit: 12, switch: 6, keycap: 6 };

export const SHIPPING_TERMS = `Shipping is ${formatVnd(SHIPPING_FEE_VND)}, and free for orders from ${formatVnd(FREE_SHIPPING_FROM_VND)}.`;

/** What a customer wants to know before they buy. */
export const shopTerms = [
  SHIPPING_TERMS,
  'Pay by bank transfer with a QR code, or in cash on delivery.',
  'Changed your mind? You can cancel until we ship.',
];

export const supportPages = [
  { href: '/track-order', label: 'Track an order' },
  { href: '/assembly', label: 'We build it for you' },
  { href: '/shipping', label: 'Shipping' },
  { href: '/returns', label: 'Returns' },
  { href: '/warranty', label: 'Warranty' },
  { href: '/contact', label: 'Contact' },
];
