import { bigint, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const bankTransfers = pgTable('bank_transfers', {
  /** The bank's own id, which is what makes repeated reports harmless. */
  id: text('id').primaryKey(),
  amountVnd: bigint('amount_vnd', { mode: 'number' }).notNull(),
  content: text('content').notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  recordedAt: timestamp('recorded_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  /** Null when the message named no order we know. */
  orderCode: text('order_code'),
});

/** One row for every time a buyer was sent to VNPay. */
export const vnpayPayments = pgTable('vnpay_payments', {
  /** Ours, and different for every try: VNPay takes each only once. */
  reference: text('reference').primaryKey(),
  orderId: uuid('order_id').notNull(),
  amountVnd: bigint('amount_vnd', { mode: 'number' }).notNull(),
  startedAt: timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  /** Null until VNPay says that the money has arrived. */
  paidAt: timestamp('paid_at', { withTimezone: true }),
  /** VNPay's own number, needed to refund the payment there. */
  transactionNumber: text('transaction_number'),
});
