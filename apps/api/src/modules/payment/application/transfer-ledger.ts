import type { BankTransfer } from '@shop/contracts';

/** Every transfer the bank has reported, once each. */
export abstract class TransferLedger {
  /** @returns false if this transfer was already recorded. */
  abstract record(transfer: BankTransfer): Promise<boolean>;
  abstract assignToOrder(transferId: string, orderCode: string): Promise<void>;
}
