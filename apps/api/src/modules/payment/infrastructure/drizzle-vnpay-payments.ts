import { eq } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import {
  type VnpayPayment,
  VnpayPayments,
} from '../application/vnpay-payments.js';
import { vnpayPayments } from './payment.schema.js';

export class DrizzleVnpayPayments extends VnpayPayments {
  constructor(private readonly session: DbSession) {
    super();
  }

  async add(payment: VnpayPayment): Promise<void> {
    await this.session.executor.insert(vnpayPayments).values(payment);
  }

  async findForUpdate(
    reference: string,
  ): Promise<(VnpayPayment & { isPaid: boolean }) | null> {
    const [row] = await this.session.executor
      .select()
      .from(vnpayPayments)
      .where(eq(vnpayPayments.reference, reference))
      .for('update');
    if (!row) return null;
    const { orderId, amountVnd, paidAt } = row;
    return { reference, orderId, amountVnd, isPaid: paidAt !== null };
  }

  async markPaid(reference: string, transactionNumber: string): Promise<void> {
    await this.session.executor
      .update(vnpayPayments)
      .set({ paidAt: new Date(), transactionNumber })
      .where(eq(vnpayPayments.reference, reference));
  }
}
