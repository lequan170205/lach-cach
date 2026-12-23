'use server';

import { orderIdSchema } from '@shop/contracts';
import { refresh } from 'next/cache';
import * as paymentApi from './api';

export type Scenario = 'full' | 'half' | 'repeated';

/** Demo only. The API refuses this once a real bank account is configured. */
export async function simulateTransfer(
  orderId: string,
  scenario: Scenario,
): Promise<void> {
  const due = await paymentApi.getPaymentInstructions(
    orderIdSchema.parse(orderId),
  );
  if (due?.isSandbox) {
    await paymentApi.simulateTransfer({
      content: due.reference,
      amountVnd:
        scenario === 'half'
          ? Math.ceil(due.amountDueVnd / 2)
          : due.amountDueVnd,
      reports: scenario === 'repeated' ? 3 : 1,
    });
  }
  refresh();
}
