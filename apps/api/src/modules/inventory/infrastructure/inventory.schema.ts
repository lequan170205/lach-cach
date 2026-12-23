import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text } from 'drizzle-orm/pg-core';

/** Refers to variants by SKU only: another module owns that table. */
export const stockItems = pgTable(
  'stock_items',
  {
    sku: text('sku').primaryKey(),
    available: integer('available').notNull(),
  },
  (table) => [
    // The last line of defence against overselling, whatever the code does.
    check('stock_items_never_negative', sql`${table.available} >= 0`),
  ],
);
