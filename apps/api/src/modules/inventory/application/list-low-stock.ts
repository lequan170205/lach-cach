import type { LowStock } from '@shop/contracts';
import type { ProductCatalog } from '../../catalog/application/product-catalog.js';
import type { Inventory } from './inventory.js';

const LOW = 5;
const SHOWN = 8;

export class ListLowStock {
  constructor(
    private readonly inventory: Inventory,
    private readonly catalog: ProductCatalog,
  ) {}

  /** Skips what is not on sale: nobody needs to restock that. */
  async execute(): Promise<LowStock> {
    const scarce = await this.inventory.scarce(LOW);
    const onSale = await this.catalog.findVariants(
      scarce.map(({ sku }) => sku),
    );
    const items = scarce.flatMap(({ sku, available }) => {
      const variant = onSale.get(sku);
      if (!variant) return [];
      const { productName, variantName } = variant;
      return [{ sku, productName, variantName, available }];
    });
    return { items: items.slice(0, SHOWN), total: items.length };
  }
}
