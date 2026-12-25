/** Money that arrived on the shop's account. */
export interface BankTransfer {
  /** The same transfer may be reported more than once, but always with this id. */
  id: string;
  amountVnd: number;
  content: string;
  occurredAt: Date;
}

/** Every transfer that was meant for an order, once each. */
export abstract class TransferLedger {
  /** @returns false if this transfer was already recorded. */
  abstract record(transfer: BankTransfer): Promise<boolean>;
  abstract assignToOrder(transferId: string, orderCode: string): Promise<void>;
}
