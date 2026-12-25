import { eq } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import {
  type BankTransfer,
  TransferLedger,
} from '../application/transfer-ledger.js';
import { bankTransfers } from './payment.schema.js';

export class DrizzleTransferLedger extends TransferLedger {
  constructor(private readonly session: DbSession) {
    super();
  }

  async record(transfer: BankTransfer): Promise<boolean> {
    // While another transaction records the same id, this waits for its outcome.
    const { rowCount } = await this.session.executor
      .insert(bankTransfers)
      .values(transfer)
      .onConflictDoNothing();
    return rowCount === 1;
  }

  async assignToOrder(transferId: string, orderCode: string): Promise<void> {
    await this.session.executor
      .update(bankTransfers)
      .set({ orderCode })
      .where(eq(bankTransfers.id, transferId));
  }
}
