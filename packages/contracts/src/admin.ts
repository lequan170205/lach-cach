import { z } from 'zod';
import {
  appearanceSchema,
  PRODUCT_KINDS,
  productSpecsSchema,
  productVariantSchema,
} from './catalog.js';
import { ORDER_STATUSES, orderIdSchema, PAYMENT_METHODS } from './ordering.js';

// ---- Orders

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  refund: z.literal('due').optional(),
  /** Part of an order code, a phone number or a name. */
  q: z.string().trim().max(100).optional(),
  /** `next` of the previous page. */
  after: z
    .string()
    .regex(/^\d{1,15}_[0-9a-f-]{36}$/)
    .optional(),
});

export const orderSummarySchema = z.object({
  id: orderIdSchema,
  code: z.string(),
  status: z.enum(ORDER_STATUSES),
  paymentMethod: z.enum(PAYMENT_METHODS),
  recipient: z.string(),
  phone: z.string(),
  placedAt: z.iso.datetime(),
  units: z.int().positive(),
  totalVnd: z.int().nonnegative(),
  refundDueVnd: z.int().nonnegative(),
});

export const orderPageSchema = z.object({
  items: z.array(orderSummarySchema),
  next: z.string().nullable(),
});

/** How much work is waiting. */
export const orderCountsSchema = z.object({
  toShip: z.int().nonnegative(),
  shipping: z.int().nonnegative(),
  refundsDue: z.int().nonnegative(),
});

export const refundOrderSchema = z.object({
  /** What the person saw as due when they sent the money. */
  amountVnd: z.int().positive(),
  /** The bank's id of the outgoing transfer. */
  reference: z.string().trim().min(3).max(100),
});

// ---- Products

export const PRODUCT_STATUSES = ['draft', 'published', 'archived'] as const;
export const MAX_VARIANTS = 12;

export const adminProductSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  description: z.string(),
  specs: productSpecsSchema,
  status: z.enum(PRODUCT_STATUSES),
  variants: z.array(productVariantSchema),
  /** Goes up with every change. Sent back to detect edits made meanwhile. */
  version: z.int().positive(),
});

export const listAdminProductsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  kind: z.enum(PRODUCT_KINDS).optional(),
  page: z.coerce.number().int().positive().max(10_000).default(1),
});

export const adminProductPageSchema = z.object({
  items: z.array(adminProductSchema),
  total: z.int().nonnegative(),
  page: z.int().positive(),
  pageSize: z.int().positive(),
});

const text = (max: number) => z.string().trim().min(1).max(max);
/** Ends up in SVG attributes, so nothing but a plain colour is accepted. */
const colourSchema = z.string().regex(/^#[0-9a-f]{6}$/i);

const productInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: text(100),
  brand: text(80),
  description: text(2000),
  specs: productSpecsSchema,
  status: z.enum(PRODUCT_STATUSES),
  variants: z
    .array(
      z.object({
        sku: z
          .string()
          .trim()
          .max(40)
          .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
        name: text(60),
        priceVnd: z.int().positive().max(1e9),
        packSize: z.int().positive().max(1000),
        appearance: z.object({
          base: colourSchema,
          accent: colourSchema,
          detail: colourSchema,
        } satisfies Record<keyof z.infer<typeof appearanceSchema>, unknown>),
      }),
    )
    .max(MAX_VARIANTS),
});

export const createProductSchema = productInputSchema;
export const updateProductSchema = productInputSchema.extend({
  version: z.int().positive(),
});

// ---- Stock

export const STOCK_REASONS = ['delivery', 'recount', 'damaged'] as const;

/**
 * A difference, not a new total: customers keep buying while someone types, and
 * a total would silently undo their orders.
 */
export const adjustStockSchema = z.object({
  sku: z.string().trim().min(1).max(40),
  change: z
    .int()
    .min(-10_000)
    .max(10_000)
    .refine((change) => change !== 0),
  reason: z.enum(STOCK_REASONS),
});

export const adjustedStockSchema = z.object({
  available: z.int().nonnegative(),
});

export const lowStockSchema = z.object({
  /** The scarcest first. */
  items: z.array(
    z.object({
      sku: z.string(),
      productName: z.string(),
      variantName: z.string(),
      available: z.int().nonnegative(),
    }),
  ),
  total: z.int().nonnegative(),
});

// ---- Sales

export const SALES_PERIODS = [7, 30, 90] as const;

export const salesQuerySchema = z.object({
  days: z.coerce
    .number()
    .pipe(z.union(SALES_PERIODS.map((days) => z.literal(days))))
    .default(30),
});

const salesTotalsSchema = z.object({
  revenueVnd: z.int().nonnegative(),
  orders: z.int().nonnegative(),
});

/** Orders the shop fulfils: neither unpaid, cancelled, expired nor returned. */
export const salesReportSchema = z.object({
  /** One entry per day in Vietnam, oldest first, ending today. */
  days: z.array(salesTotalsSchema.extend({ date: z.iso.date() })),
  total: salesTotalsSchema,
  /** The same number of days just before. */
  previous: salesTotalsSchema,
  topProducts: z.array(
    z.object({
      name: z.string(),
      units: z.int().positive(),
      revenueVnd: z.int().nonnegative(),
    }),
  ),
});

// ---- Audit log

export const AUDIT_ACTIONS = [
  'order.shipped',
  'order.delivered',
  'order.returned',
  'order.cancelled',
  'order.refunded',
  'product.created',
  'product.updated',
  'stock.adjusted',
] as const;

export const auditQuerySchema = z.object({
  /** An order code, a product slug or a SKU. */
  subject: z.string().trim().min(1).max(100).optional(),
  before: z.coerce.number().int().positive().optional(),
});

export const auditEntrySchema = z.object({
  id: z.int().positive(),
  at: z.iso.datetime(),
  staffName: z.string(),
  action: z.enum(AUDIT_ACTIONS),
  subject: z.string(),
  details: z.record(z.string(), z.unknown()),
});

export const auditPageSchema = z.object({
  items: z.array(auditEntrySchema),
  next: z.int().positive().nullable(),
});

/** `details` of `product.updated`. Long texts are named without their values. */
export const productChangeSchema = z.object({
  field: z.string(),
  sku: z.string().optional(),
  from: z.union([z.string(), z.number()]).optional(),
  to: z.union([z.string(), z.number()]).optional(),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type OrderSummary = z.infer<typeof orderSummarySchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;
export type OrderCounts = z.infer<typeof orderCountsSchema>;
export type RefundOrder = z.infer<typeof refundOrderSchema>;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export type AdminProduct = z.infer<typeof adminProductSchema>;
export type ListAdminProductsQuery = z.infer<
  typeof listAdminProductsQuerySchema
>;
export type AdminProductPage = z.infer<typeof adminProductPageSchema>;
export type CreateProduct = z.infer<typeof createProductSchema>;
export type UpdateProduct = z.infer<typeof updateProductSchema>;
export type StockReason = (typeof STOCK_REASONS)[number];
export type AdjustStock = z.infer<typeof adjustStockSchema>;
export type AdjustedStock = z.infer<typeof adjustedStockSchema>;
export type LowStock = z.infer<typeof lowStockSchema>;
export type SalesQuery = z.infer<typeof salesQuerySchema>;
export type SalesReport = z.infer<typeof salesReportSchema>;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export type AuditQuery = z.infer<typeof auditQuerySchema>;
export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type AuditPage = z.infer<typeof auditPageSchema>;
export type ProductChange = z.infer<typeof productChangeSchema>;
