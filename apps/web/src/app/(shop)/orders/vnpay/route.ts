import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { reportVnpayReturn } from '@/features/payment/api';

/** VNPay sends the buyer here, with the signed result in the address. */
export async function GET(request: NextRequest): Promise<never> {
  const result = await reportVnpayReturn(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  // Nothing in an address that anybody could have made up is to be believed.
  if (!result) redirect('/track-order');
  redirect(
    result.outcome === 'paid'
      ? `/orders/${result.orderId}`
      : `/orders/${result.orderId}?vnpay=${result.outcome}`,
  );
}
