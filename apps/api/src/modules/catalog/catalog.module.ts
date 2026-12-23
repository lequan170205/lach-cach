import { Module } from '@nestjs/common';
import { DbSession } from '../../database/db-session.js';
import { Transactions } from '../../shared/application/transactions.js';
import { AuditLog } from '../audit/application/audit-log.js';
import { AuditModule } from '../audit/audit.module.js';
import { ProductCatalog } from './application/product-catalog.js';
import { ProductDesk } from './application/product-desk.js';
import { ProductRepository } from './application/product.repository.js';
import { SaveProduct } from './application/save-product.js';
import { DrizzleProductCatalog } from './infrastructure/drizzle-product-catalog.js';
import { DrizzleProductDesk } from './infrastructure/drizzle-product-desk.js';
import { DrizzleProductRepository } from './infrastructure/drizzle-product.repository.js';
import { AdminProductsController } from './presentation/admin-products.controller.js';
import { CatalogController } from './presentation/catalog.controller.js';
import { PartsController } from './presentation/parts.controller.js';

/** The only place that knows which implementation stands behind each port. */
@Module({
  imports: [AuditModule],
  controllers: [CatalogController, PartsController, AdminProductsController],
  providers: [
    {
      provide: ProductCatalog,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleProductCatalog(session),
    },
    {
      provide: ProductDesk,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleProductDesk(session),
    },
    {
      provide: ProductRepository,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleProductRepository(session),
    },
    {
      provide: SaveProduct,
      inject: [Transactions, ProductRepository, AuditLog],
      useFactory: (...deps: ConstructorParameters<typeof SaveProduct>) =>
        new SaveProduct(...deps),
    },
  ],
  exports: [ProductCatalog, ProductDesk],
})
export class CatalogModule {}
