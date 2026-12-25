import { Module } from '@nestjs/common';
import { loadEnv } from '../../config/env.js';
import { DbSession } from '../../database/db-session.js';
import { Transactions } from '../../shared/application/transactions.js';
import { PayableOrders } from '../ordering/application/payable-orders.js';
import { OrderingModule } from '../ordering/ordering.module.js';
import { ReceiveVnpayResult } from './application/receive-vnpay-result.js';
import { StartVnpayPayment } from './application/start-vnpay-payment.js';
import { VnpayGateway } from './application/vnpay-gateway.js';
import { VnpayPayments } from './application/vnpay-payments.js';
import { DrizzleVnpayPayments } from './infrastructure/drizzle-vnpay-payments.js';
import { SignedVnpayGateway } from './infrastructure/signed-vnpay-gateway.js';
import { VnpayController } from './presentation/vnpay.controller.js';

/** Only part of the app once the shop has an account at VNPay. */
@Module({
  imports: [OrderingModule],
  controllers: [VnpayController],
  providers: [
    { provide: VnpayGateway, useFactory: gatewayFromEnv },
    {
      provide: VnpayPayments,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleVnpayPayments(session),
    },
    {
      provide: StartVnpayPayment,
      inject: [PayableOrders, VnpayPayments, VnpayGateway],
      useFactory: (...deps: ConstructorParameters<typeof StartVnpayPayment>) =>
        new StartVnpayPayment(...deps),
    },
    {
      provide: ReceiveVnpayResult,
      inject: [Transactions, VnpayPayments, PayableOrders, VnpayGateway],
      useFactory: (...deps: ConstructorParameters<typeof ReceiveVnpayResult>) =>
        new ReceiveVnpayResult(...deps),
    },
  ],
})
export class VnpayModule {}

function gatewayFromEnv(): VnpayGateway {
  const env = loadEnv();
  if (!env.VNPAY_TMN_CODE || !env.VNPAY_HASH_SECRET) {
    throw new Error('VnpayModule needs an account at VNPay');
  }
  return new SignedVnpayGateway({
    tmnCode: env.VNPAY_TMN_CODE,
    hashSecret: env.VNPAY_HASH_SECRET,
    url: env.VNPAY_URL,
  });
}
