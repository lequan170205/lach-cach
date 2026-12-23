import { Module } from '@nestjs/common';
import { DbSession } from '../../database/db-session.js';
import { Transactions } from '../../shared/application/transactions.js';
import { AuditLog } from '../audit/application/audit-log.js';
import { AuditModule } from '../audit/audit.module.js';
import { ProductCatalog } from '../catalog/application/product-catalog.js';
import { ProductDesk } from '../catalog/application/product-desk.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AdjustStock } from './application/adjust-stock.js';
import { Inventory } from './application/inventory.js';
import { ListLowStock } from './application/list-low-stock.js';
import { DrizzleInventory } from './infrastructure/drizzle-inventory.js';
import { AdminStockController } from './presentation/admin-stock.controller.js';
import { StockController } from './presentation/stock.controller.js';

@Module({
  imports: [CatalogModule, AuditModule],
  controllers: [StockController, AdminStockController],
  providers: [
    {
      provide: Inventory,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleInventory(session),
    },
    {
      provide: AdjustStock,
      inject: [Transactions, ProductDesk, Inventory, AuditLog],
      useFactory: (...deps: ConstructorParameters<typeof AdjustStock>) =>
        new AdjustStock(...deps),
    },
    {
      provide: ListLowStock,
      inject: [Inventory, ProductCatalog],
      useFactory: (...deps: ConstructorParameters<typeof ListLowStock>) =>
        new ListLowStock(...deps),
    },
  ],
  exports: [Inventory],
})
export class InventoryModule {}
