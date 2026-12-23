import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Appearance } from '../domain/product.js';
import type { ProductSpecs } from '../domain/product-specs.js';

export const productKind = pgEnum('product_kind', [
  'keyboard-kit',
  'switch',
  'keycap-set',
  'service',
]);

export const productStatus = pgEnum('product_status', [
  'draft',
  'published',
  'archived',
]);

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    brand: text('brand').notNull(),
    description: text('description').notNull(),
    kind: productKind('kind').notNull(),
    specs: jsonb('specs').$type<ProductSpecs>().notNull(),
    status: productStatus('status').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('products_storefront_idx').on(
      table.status,
      table.kind,
      table.createdAt,
    ),
    check(
      'products_kind_matches_specs',
      sql`${table.specs}->>'kind' = ${table.kind}::text`,
    ),
  ],
);

export const productVariants = pgTable(
  'product_variants',
  {
    sku: text('sku').primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priceVnd: integer('price_vnd').notNull(),
    packSize: integer('pack_size').notNull().default(1),
    appearance: jsonb('appearance').$type<Appearance>().notNull(),
    /** Display order within the product. */
    position: integer('position').notNull(),
  },
  (table) => [
    index('product_variants_product_idx').on(table.productId, table.position),
    check('product_variants_price_not_negative', sql`${table.priceVnd} >= 0`),
    check('product_variants_pack_not_empty', sql`${table.packSize} > 0`),
  ],
);
