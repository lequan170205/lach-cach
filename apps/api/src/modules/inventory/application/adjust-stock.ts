import type { AdjustStock as Adjustment } from '@shop/contracts';
import type { Staff } from '../../../shared/application/staff-authenticator.js';
import type { Transactions } from '../../../shared/application/transactions.js';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import type { AuditLog } from '../../audit/application/audit-log.js';
import type { ProductDesk } from '../../catalog/application/product-desk.js';
import type { Inventory } from './inventory.js';

export class AdjustStock {
  constructor(
    private readonly transactions: Transactions,
    private readonly products: ProductDesk,
    private readonly inventory: Inventory,
    private readonly audit: AuditLog,
  ) {}

  /** @returns what is available afterwards. */
  async execute(
    { sku, change, reason }: Adjustment,
    staff: Staff,
  ): Promise<number> {
    if (!(await this.products.hasVariant(sku))) {
      throw new NotFoundError('UNKNOWN_SKU', `No product has the SKU ${sku}`);
    }
    return this.transactions.run(async () => {
      const available = await this.inventory.adjust(sku, change);
      await this.audit.record({
        staff,
        action: 'stock.adjusted',
        subject: sku,
        details: { change, reason, available },
      });
      return available;
    });
  }
}
