import type { PaymentInstructions } from '@shop/contracts';
import type { PayableOrders } from '../../ordering/application/payable-orders.js';
import type { BankAccount } from '../domain/bank-account.js';
import { vietQrPayload } from '../domain/viet-qr.js';

export class GetPaymentInstructions {
  constructor(
    private readonly orders: PayableOrders,
    private readonly account: BankAccount,
  ) {}

  /** @returns null when there is nothing to pay. */
  async execute(orderId: string): Promise<PaymentInstructions | null> {
    const order = await this.orders.find(orderId);
    if (!order) return null;

    // Many banks reject punctuation in transfer messages.
    const reference = order.code.replace('-', '');
    return {
      reference,
      amountDueVnd: order.amountDueVnd,
      bankName: this.account.bankName,
      accountNumber: this.account.number,
      accountName: this.account.name,
      qrPayload: vietQrPayload(this.account, order.amountDueVnd, reference),
      expiresAt: order.expiresAt.toISOString(),
      isSandbox: this.account.isSandbox,
    };
  }
}
