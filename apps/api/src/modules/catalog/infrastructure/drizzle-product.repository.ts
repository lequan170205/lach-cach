import { asc, eq } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import type { DbSession } from '../../../database/db-session.js';
import { ConflictError } from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import { ProductRepository } from '../application/product.repository.js';
import { Product } from '../domain/product.js';
import { products, productVariants } from './catalog.schema.js';

export class DrizzleProductRepository extends ProductRepository {
  constructor(private readonly session: DbSession) {
    super();
  }

  add(product: Product): Promise<void> {
    return this.write(product, async () => {
      await this.session.executor
        .insert(products)
        .values({ id: product.id, ...toRow(product) });
    });
  }

  update(product: Product): Promise<void> {
    return this.write(product, async () => {
      await this.session.executor
        .update(products)
        .set(toRow(product))
        .where(eq(products.id, product.id));
      await this.session.executor
        .delete(productVariants)
        .where(eq(productVariants.productId, product.id));
    });
  }

  async findForUpdate(id: string): Promise<Product | null> {
    const [row] = await this.session.executor
      .select()
      .from(products)
      .where(eq(products.id, id))
      .for('update');
    if (!row) return null;

    const variants = await this.session.executor
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.position));
    return Product.restore(
      {
        id: row.id,
        slug: row.slug,
        name: row.name,
        brand: row.brand,
        description: row.description,
        specs: row.specs,
        status: row.status,
        variants: variants.map(
          ({ sku, name, priceVnd, packSize, appearance }) => ({
            sku,
            name,
            price: Money.vnd(priceVnd),
            packSize,
            appearance,
          }),
        ),
      },
      row.version,
    );
  }

  private async write(
    product: Product,
    writeProduct: () => Promise<void>,
  ): Promise<void> {
    try {
      await this.session.run(async () => {
        await writeProduct();
        if (product.variants.length === 0) return;
        await this.session.executor.insert(productVariants).values(
          product.variants.map((variant, position) => ({
            sku: variant.sku,
            productId: product.id,
            name: variant.name,
            priceVnd: variant.price.amount,
            packSize: variant.packSize,
            appearance: variant.appearance,
            position,
          })),
        );
      });
    } catch (error) {
      throw asConflict(error) ?? error;
    }
  }
}

const toRow = (product: Product) => ({
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  description: product.description,
  kind: product.specs.kind,
  specs: product.specs,
  status: product.status,
  version: product.version,
});

/** Leaves it to the unique indexes to notice two products saved at once. */
function asConflict(error: unknown): ConflictError | null {
  const cause = error instanceof Error ? error.cause : null;
  if (!(cause instanceof DatabaseError) || cause.code !== '23505') return null;
  // For example: Key (sku)=(STEADYRED-35) already exists.
  const value = /\)=\((.+)\)/.exec(cause.detail ?? '')?.[1];
  return cause.table === 'product_variants'
    ? new ConflictError('SKU_TAKEN', `SKU ${value} is in use`, { sku: value })
    : new ConflictError('SLUG_TAKEN', `Slug ${value} is in use`);
}
