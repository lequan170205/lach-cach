import { bigint, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const messages = pgTable(
  'messages',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    text: text('text').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
    answeredAt: timestamp('answered_at', { withTimezone: true }),
    /** Copied, so it stays right after someone changes their name. */
    answeredBy: text('answered_by'),
  },
  // For counting the messages of the last hour.
  (table) => [index('messages_sent_at_idx').on(table.sentAt)],
);
