import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { loadEnv } from '../../config/env.js';
import { DbSession } from '../../database/db-session.js';
import { Transactions } from '../../shared/application/transactions.js';
import { AuditLog } from '../audit/application/audit-log.js';
import { AuditModule } from '../audit/audit.module.js';
import { ProductCatalog } from '../catalog/application/product-catalog.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { Inventory } from '../inventory/application/inventory.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { CancelOrder } from './application/cancel-order.js';
import { ExpireOrders } from './application/expire-orders.js';
import { FindOrder } from './application/find-order.js';
import {
  OFFERED_PAYMENT_METHODS,
  type OfferedPaymentMethods,
} from './application/offered-payment-methods.js';
import { OrderOverview } from './application/order-overview.js';
import { OrderRepository } from './application/order.repository.js';
import { PayableOrders } from './application/payable-orders.js';
import { PlaceOrder } from './application/place-order.js';
import { ProcessOrder } from './application/process-order.js';
import { QuoteCart } from './application/quote-cart.js';
import { DrizzleOrderOverview } from './infrastructure/drizzle-order-overview.js';
import { DrizzleOrderRepository } from './infrastructure/drizzle-order.repository.js';
import { AdminOrdersController } from './presentation/admin-orders.controller.js';
import { ExpireBeforeRequest } from './presentation/expire-before-request.js';
import { OrderingController } from './presentation/ordering.controller.js';

/** Use cases are plain classes, so this module does the wiring for them. */
@Module({
  imports: [CatalogModule, InventoryModule, AuditModule],
  controllers: [OrderingController, AdminOrdersController],
  providers: [
    {
      provide: OFFERED_PAYMENT_METHODS,
      useFactory: (): OfferedPaymentMethods =>
        loadEnv().VNPAY_TMN_CODE
          ? ['bank-transfer', 'vnpay', 'cod']
          : ['bank-transfer', 'cod'],
    },
    {
      provide: OrderRepository,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleOrderRepository(session),
    },
    {
      provide: OrderOverview,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleOrderOverview(session),
    },
    {
      provide: QuoteCart,
      inject: [ProductCatalog, Inventory],
      useFactory: (...deps: ConstructorParameters<typeof QuoteCart>) =>
        new QuoteCart(...deps),
    },
    {
      provide: PlaceOrder,
      inject: [
        Transactions,
        OrderRepository,
        ProductCatalog,
        Inventory,
        OFFERED_PAYMENT_METHODS,
      ],
      useFactory: (...deps: ConstructorParameters<typeof PlaceOrder>) =>
        new PlaceOrder(...deps),
    },
    {
      provide: CancelOrder,
      inject: [Transactions, OrderRepository, Inventory],
      useFactory: (...deps: ConstructorParameters<typeof CancelOrder>) =>
        new CancelOrder(...deps),
    },
    {
      provide: FindOrder,
      inject: [OrderRepository],
      useFactory: (orders: OrderRepository) => new FindOrder(orders),
    },
    {
      provide: ProcessOrder,
      inject: [Transactions, OrderRepository, Inventory, CancelOrder, AuditLog],
      useFactory: (...deps: ConstructorParameters<typeof ProcessOrder>) =>
        new ProcessOrder(...deps),
    },
    {
      provide: PayableOrders,
      inject: [Transactions, OrderRepository, Inventory],
      useFactory: (...deps: ConstructorParameters<typeof PayableOrders>) =>
        new PayableOrders(...deps),
    },
    {
      provide: ExpireOrders,
      inject: [Transactions, OrderRepository, Inventory],
      useFactory: (...deps: ConstructorParameters<typeof ExpireOrders>) =>
        new ExpireOrders(...deps),
    },
  ],
  exports: [PayableOrders],
})
export class OrderingModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Stock and orders show up on nearly every route.
    consumer.apply(ExpireBeforeRequest).forRoutes('{*path}');
  }
}
