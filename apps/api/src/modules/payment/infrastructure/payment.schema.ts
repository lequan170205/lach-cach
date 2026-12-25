import { bigint, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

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
