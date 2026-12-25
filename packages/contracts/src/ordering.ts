import { z } from 'zod';
import { appearanceSchema, productSpecsSchema } from './catalog.js';

/** Enough switches for the largest kit when they come in boxes of ten. */
export const MAX_LINE_QUANTITY = 12;
export const MAX_CART_LINES = 20;
/** In one question about stock. */
export const MAX_STOCK_SKUS = 200;

const skuSchema = z.string().min(1).max(64);

export const cartLineSchema = z.object({
  sku: skuSchema,
  quantity: z.int().min(1).max(MAX_LINE_QUANTITY),
});

export const cartLinesSchema = z
  .array(cartLineSchema)
  .min(1)
  .max(MAX_CART_LINES)
  .refine(
    (lines) => new Set(lines.map((line) => line.sku)).size === lines.length,
    { message: 'Each SKU may appear only once' },
  );

export const quoteCartSchema = z.object({ lines: cartLinesSchema });

/** The cart priced by the server, at this moment. Nothing is reserved. */
export const cartQuoteSchema = z.object({
  lines: z.array(
    z.object({
      sku: z.string(),
      quantity: z.int().positive(),
      productSlug: z.string(),
      productName: z.string(),
      variantName: z.string(),
      specs: productSpecsSchema,
      appearance: appearanceSchema,
      unitPriceVnd: z.int().nonnegative(),
      lineTotalVnd: z.int().nonnegative(),
      available: z.int().nonnegative(),
    }),
  ),
  /** SKUs in the cart that are no longer sold. */
  discontinued: z.array(z.string()),
  subtotalVnd: z.int().nonnegative(),
  shippingVnd: z.int().nonnegative(),
  totalVnd: z.int().nonnegative(),
});

/** Accepts 0912 345 678 and +84 912 345 678, and yields 0912345678. */
export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s.-]/g, '').replace(/^\+?84/, '0'))
  .pipe(
    z.string().regex(/^0[35789]\d{8}$/, 'Invalid Vietnamese mobile number'),
  );

export const contactSchema = z.object({
  recipient: z.string().trim().min(1).max(100),
  phone: phoneSchema,
  address: z.string().trim().min(10).max(300),
  note: z.string().trim().max(500).default(''),
});

export const PAYMENT_METHODS = ['bank-transfer', 'vnpay', 'cod'] as const;

/** The ones that buyers can choose now. */
export const offeredMethodsSchema = z.array(z.enum(PAYMENT_METHODS)).min(1);

export const placeOrderSchema = z.object({
  lines: cartLinesSchema,
  contact: contactSchema,
  paymentMethod: z.enum(PAYMENT_METHODS),
  /** What the buyer saw. The order is refused if the real total differs. */
  expectedTotalVnd: z.int().nonnegative(),
});

export const findOrderSchema = z.object({
  /** As the buyer typed it. */
  code: z.string().trim().min(1).max(40),
  phone: phoneSchema,
});

export const idempotencyKeySchema = z.uuid();
export const orderIdSchema = z.uuid();

export const ORDER_STATUSES = [
  /** Stock is held until `expiresAt`. */
  'awaiting-payment',
  /** The shop will deliver it. */
  'placed',
  'shipping',
  'delivered',
  /** Nobody took the parcel. The stock is back on sale. */
  'returned',
  /** Not paid in time. The stock is back on sale. */
  'expired',
  'cancelled',
] as const;

export const orderSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: z.enum(ORDER_STATUSES),
  placedAt: z.iso.datetime(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  expiresAt: z.iso.datetime().nullable(),
  contact: z.object({
    recipient: z.string(),
    phone: z.string(),
    address: z.string(),
    note: z.string(),
  }),
  lines: z.array(
    z.object({
      sku: z.string(),
      productName: z.string(),
      variantName: z.string(),
      unitPriceVnd: z.int().nonnegative(),
      quantity: z.int().positive(),
      lineTotalVnd: z.int().nonnegative(),
    }),
  ),
  subtotalVnd: z.int().nonnegative(),
  shippingVnd: z.int().nonnegative(),
  totalVnd: z.int().nonnegative(),
  /** Everything the buyer has transferred for this order. */
  receivedVnd: z.int().nonnegative(),
  /** What the shop has sent back. */
  refundedVnd: z.int().nonnegative(),
  /** Money the shop holds without owing goods for it. */
  refundDueVnd: z.int().nonnegative(),
});

export const stockQuerySchema = z.object({
  skus: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(skuSchema).min(1).max(MAX_STOCK_SKUS)),
});

/** Units that can be ordered now, by SKU. */
export const stockSchema = z.record(z.string(), z.int().nonnegative());

/** Body of every 4xx answer caused by a business rule. */
export const businessErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});

export const outOfStockDetailsSchema = z.object({
  items: z.array(
    z.object({ sku: z.string(), available: z.int().nonnegative() }),
  ),
});

export const keyReusedDetailsSchema = z.object({ orderId: z.uuid() });

export type CartLine = z.infer<typeof cartLineSchema>;
export type CartQuote = z.infer<typeof cartQuoteSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type PlaceOrder = z.infer<typeof placeOrderSchema>;
export type FindOrder = z.infer<typeof findOrderSchema>;
export type Order = z.infer<typeof orderSchema>;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type StockQuery = z.infer<typeof stockQuerySchema>;
export type Stock = z.infer<typeof stockSchema>;
