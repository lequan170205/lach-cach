'use server';

import { isIP } from 'node:net';
import { orderIdSchema } from '@shop/contracts';
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SITE_URL } from '@/shared/site-url';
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

export async function payAtVnpay(orderId: string): Promise<void> {
  const forwardedFor = (await headers()).get('x-forwarded-for');
  const address = forwardedFor?.split(',')[0]?.trim() ?? '';
  const page = await paymentApi.startVnpayPayment(
    orderIdSchema.parse(orderId),
    {
      returnUrl: `${SITE_URL}/orders/vnpay`,
      ipAddress: isIP(address) ? address : '127.0.0.1',
    },
  );
  if (page) redirect(page);
  // Paid, cancelled or expired by now, which the refreshed page shows.
  refresh();
}
