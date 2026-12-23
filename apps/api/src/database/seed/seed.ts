import { createHash } from 'node:crypto';
import { Product } from '../../modules/catalog/domain/product.js';
import { DrizzleProductRepository } from '../../modules/catalog/infrastructure/drizzle-product.repository.js';
import { stockItems } from '../../modules/inventory/infrastructure/inventory.schema.js';
import { Money } from '../../shared/domain/money.js';
import type { Database } from '../database.js';
import { DbSession } from '../db-session.js';
import { seedProducts } from './products.js';

const DEFAULT_STOCK = 25;

/** Exceptions, among them one for every stock state that the shop shows. */
const ownStock: Record<string, number> = {
  'NEO80-PURPLE': 0,
  'NEO65-BURGUNDY': 2,
  'KCOEM-BLUISH': 1,
  // How many keyboards the shop can build.
  ASSEMBLY: 200,
  'ASSEMBLY-LUBED': 200,
};

/** Goes through the domain model, so sample data obeys the same rules. */
export async function seed(db: Database): Promise<number> {
  const repository = new DrizzleProductRepository(new DbSession(db));

  for (const { variants, ...props } of seedProducts) {
    const id = stableId(props.slug);
    // Seeding again must not undo what was edited since.
    if (await repository.findForUpdate(id)) continue;

    const product = Product.draft({ ...props, id });
    product.revise(
      props,
      variants.map(([sku, name, priceVnd, appearance, packSize = 1]) => ({
        sku,
        name,
        price: Money.vnd(priceVnd),
        packSize,
        appearance,
      })),
    );
    product.changeStatus('published');
    await repository.add(product);
  }

  await db
    .insert(stockItems)
    .values(
      seedProducts
        .flatMap((product) => product.variants)
        .map(([sku]) => ({
          sku,
          available: ownStock[sku] ?? DEFAULT_STOCK,
        })),
    )
    // Nor what has been sold since.
    .onConflictDoNothing();

  return seedProducts.length;
}

/** The same slug always gets the same id, so seeding twice adds nothing. */
function stableId(slug: string): string {
  const hex = createHash('sha256').update(slug).digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}
