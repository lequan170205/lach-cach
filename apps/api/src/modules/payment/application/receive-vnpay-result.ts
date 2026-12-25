import type { VnpayOutcome } from '@shop/contracts';
import type { Transactions } from '../../../shared/application/transactions.js';
import type { PayableOrders } from '../../ordering/application/payable-orders.js';
import type { VnpayGateway } from './vnpay-gateway.js';
import type { VnpayPayments } from './vnpay-payments.js';

export type VnpayReceipt =
  | { status: 'forged' | 'unknown' | 'wrong-amount' }
  | ({ status: 'recorded' | 'already-recorded' } & VnpayOutcome);

export class ReceiveVnpayResult {
  constructor(
    private readonly transactions: Transactions,
    private readonly payments: VnpayPayments,
    private readonly orders: PayableOrders,
    private readonly gateway: VnpayGateway,
  ) {}

  /**
   * VNPay reports a payment twice: directly to the API, and in the address that
   * it sends the buyer back to. Both are signed, so whichever comes first
   * counts, and the other changes nothing.
   */
  async execute(
    parameters: Readonly<Record<string, string>>,
  ): Promise<VnpayReceipt> {
    const result = this.gateway.read(parameters);
    if (!result) return { status: 'forged' };

    return this.transactions.run(async () => {
      const payment = await this.payments.findForUpdate(result.reference);
      if (!payment) return { status: 'unknown' };
      if (payment.amountVnd !== result.amountVnd) {
        return { status: 'wrong-amount' };
      }

      const { orderId } = payment;
      // Money that has arrived stays, whatever is reported afterwards.
      if (payment.isPaid) {
        return { status: 'already-recorded', orderId, outcome: 'paid' };
      }
      if (result.outcome === 'paid') {
        await this.payments.markPaid(
          result.reference,
          result.transactionNumber,
        );
        await this.orders.receive(result.reference, result.amountVnd);
      }
      return { status: 'recorded', orderId, outcome: result.outcome };
    });
  }
}
