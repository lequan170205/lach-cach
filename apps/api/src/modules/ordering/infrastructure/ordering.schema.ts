import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const orderStatus = pgEnum('order_status', [
  'awaiting-payment',
  'placed',
  'shipping',
  'delivered',
  'returned',
  'expired',
  'cancelled',
]);

export const paymentMethod = pgEnum('payment_method', [
  'cod',
  'bank-transfer',
  'vnpay',
]);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    code: text('code').notNull().unique(),
    idempotencyKey: uuid('idempotency_key').notNull().unique(),
    status: orderStatus('status').notNull(),
    recipient: text('recipient').notNull(),
    phone: text('phone').notNull(),
    address: text('address').notNull(),
    note: text('note').notNull(),
    shippingVnd: integer('shipping_vnd').notNull(),
    placedAt: timestamp('placed_at', { withTimezone: true }).notNull(),
    paymentMethod: paymentMethod('payment_method').notNull().default('cod'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    receivedVnd: bigint('received_vnd', { mode: 'number' })
      .notNull()
      .default(0),
    refundedVnd: bigint('refunded_vnd', { mode: 'number' })
      .notNull()
      .default(0),
    /** Worked out by the domain and copied here, only to search by it. */
    refundDueVnd: bigint('refund_due_vnd', { mode: 'number' })
      .notNull()
      .default(0),
  },
  (table) => [
    // For paging through orders, the latest first. Read backwards: Drizzle's
    // desc() adds NULLS LAST, which does not match a plain ORDER BY … DESC.
    index('orders_latest_idx').on(table.placedAt, table.id),
    // Refunds are rare, so this one stays tiny.
    index('orders_refund_due_idx')
      .on(table.placedAt, table.id)
      .where(sql`${table.refundDueVnd} > 0`),
    // For the job that looks for overdue orders every few seconds.
    index('orders_overdue_idx').on(table.status, table.expiresAt),
  ],
);

/** A record of what was bought, so it keeps no link to the live product. */
export const orderLines = pgTable(
  'order_lines',
  {
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    sku: text('sku').notNull(),
    productName: text('product_name').notNull(),
    variantName: text('variant_name').notNull(),
    unitPriceVnd: integer('unit_price_vnd').notNull(),
    quantity: integer('quantity').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orderId, table.position] }),
    check('order_lines_quantity_positive', sql`${table.quantity} > 0`),
  ],
);
