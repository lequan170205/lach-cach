import type { Transactions } from '../../../shared/application/transactions.js';
import type { PayableOrders } from '../../ordering/application/payable-orders.js';
import type { BankTransfer, TransferLedger } from './transfer-ledger.js';

export class ReceiveTransfer {
  constructor(
    private readonly transactions: Transactions,
    private readonly ledger: TransferLedger,
    private readonly orders: PayableOrders,
  ) {}

  /**
   * Handles each transfer once, however often the bank reports it. The ledger
   * entry and its effect on the order are stored together: a crash in between
   * undoes both, and the bank's next report starts afresh.
   *
   * The account may also receive money that has nothing to do with the shop.
   * That is nobody's business here, so it is not even stored.
   */
  async execute(transfer: BankTransfer): Promise<void> {
    if (!this.orders.isMeantForOrder(transfer.content)) return;

    await this.transactions.run(async () => {
      if (!(await this.ledger.record(transfer))) return;

      const orderCode = await this.orders.receive(
        transfer.content,
        transfer.amountVnd,
      );
      // With a code we never gave out, it stays in the ledger, for a person to look into.
      if (orderCode) await this.ledger.assignToOrder(transfer.id, orderCode);
    });
  }
}
