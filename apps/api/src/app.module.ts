import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { loadEnv } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { OrderingModule } from './modules/ordering/ordering.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { VnpayModule } from './modules/payment/vnpay.module.js';
import { SupportModule } from './modules/support/support.module.js';
import { ApiKeyGuard } from './shared/presentation/api-key-guard.js';
import { DomainErrorFilter } from './shared/presentation/domain-error.filter.js';
import { StaffGuard } from './shared/presentation/staff-guard.js';

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    AuditModule,
    CatalogModule,
    InventoryModule,
    OrderingModule,
    PaymentModule,
    ...(loadEnv().VNPAY_TMN_CODE ? [VnpayModule] : []),
    SupportModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_GUARD, useClass: StaffGuard },
  ],
})
export class AppModule {}
