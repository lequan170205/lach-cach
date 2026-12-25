import { Module } from '@nestjs/common';
import { loadEnv } from '../../config/env.js';
import { DbSession } from '../../database/db-session.js';
import { Transactions } from '../../shared/application/transactions.js';
import { PayableOrders } from '../ordering/application/payable-orders.js';
import { OrderingModule } from '../ordering/ordering.module.js';
import { GetPaymentInstructions } from './application/get-payment-instructions.js';
import { ReceiveTransfer } from './application/receive-transfer.js';
import { TransferLedger } from './application/transfer-ledger.js';
import { type BankAccount, SANDBOX_ACCOUNT } from './domain/bank-account.js';
import { DrizzleTransferLedger } from './infrastructure/drizzle-transfer-ledger.js';
import { BANK_ACCOUNT } from './presentation/bank-account.token.js';
import { PaymentController } from './presentation/payment.controller.js';
import { SandboxBankController } from './presentation/sandbox-bank.controller.js';

function bankAccountFromEnv(): BankAccount {
  const env = loadEnv();
  if (!env.BANK_BIN || !env.BANK_ACCOUNT_NUMBER || !env.BANK_ACCOUNT_NAME) {
    return SANDBOX_ACCOUNT;
  }
  return {
    bin: env.BANK_BIN,
    bankName: env.BANK_NAME,
    number: env.BANK_ACCOUNT_NUMBER,
    name: env.BANK_ACCOUNT_NAME,
    isSandbox: false,
  };
}

@Module({
  imports: [OrderingModule],
  controllers: [PaymentController, SandboxBankController],
  providers: [
    { provide: BANK_ACCOUNT, useFactory: bankAccountFromEnv },
    {
      provide: TransferLedger,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleTransferLedger(session),
    },
    {
      provide: ReceiveTransfer,
      inject: [Transactions, TransferLedger, PayableOrders],
      useFactory: (...deps: ConstructorParameters<typeof ReceiveTransfer>) =>
        new ReceiveTransfer(...deps),
    },
    {
      provide: GetPaymentInstructions,
      inject: [PayableOrders, BANK_ACCOUNT],
      useFactory: (
        ...deps: ConstructorParameters<typeof GetPaymentInstructions>
      ) => new GetPaymentInstructions(...deps),
    },
  ],
})
export class PaymentModule {}
