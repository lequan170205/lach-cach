import type { CartLine, CartQuote } from '@shop/contracts';
import { Money } from '../../../shared/domain/money.js';
import type { ProductCatalog } from '../../catalog/application/product-catalog.js';
import type { Inventory } from '../../inventory/application/inventory.js';
import { shippingFee } from '../domain/shipping-policy.js';

/** Prices a cart without promising anything: only placing an order takes stock. */
export class QuoteCart {
  constructor(
    private readonly catalog: ProductCatalog,
    private readonly inventory: Inventory,
  ) {}

  async execute(cart: CartLine[]): Promise<CartQuote> {
    const skus = cart.map((line) => line.sku);
    const [variants, stock] = await Promise.all([
      this.catalog.findVariants(skus),
      this.inventory.available(skus),
    ]);

    const lines: CartQuote['lines'] = [];
    const discontinued: string[] = [];
    let subtotal = Money.vnd(0);

    for (const { sku, quantity } of cart) {
      const variant = variants.get(sku);
      if (!variant) {
        discontinued.push(sku);
        continue;
      }
      const { priceVnd, ...description } = variant;
      const lineTotal = Money.vnd(priceVnd).times(quantity);
      subtotal = subtotal.plus(lineTotal);
      lines.push({
        ...description,
        quantity,
        unitPriceVnd: priceVnd,
        lineTotalVnd: lineTotal.amount,
        available: stock.get(sku) ?? 0,
      });
    }

    const shipping = lines.length > 0 ? shippingFee(subtotal) : Money.vnd(0);
    return {
      lines,
      discontinued,
      subtotalVnd: subtotal.amount,
      shippingVnd: shipping.amount,
      totalVnd: subtotal.plus(shipping).amount,
    };
  }
}
