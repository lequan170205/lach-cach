import type { Order } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import {
  guideHref,
  picksFrom,
  servicesIn,
  toOptions,
} from '@/features/builder/build';
import { listParts } from '@/features/catalog/api';
import { Countdown } from '@/features/payment/components/countdown';
import { PaymentPanel } from '@/features/payment/components/payment-panel';
import { RefreshWhileWaiting } from '@/features/payment/components/refresh-while-waiting';
import { VnpayPanel } from '@/features/payment/components/vnpay-panel';
import { getPaymentInstructions, getVnpayDue } from '@/features/payment/api';
import { cancelOrder } from '@/features/ordering/actions';
import { getOrder } from '@/features/ordering/api';
import { OrderLines } from '@/features/ordering/components/order-lines';
import { formatDateTime, formatTime, formatVnd } from '@/shared/format';
import { LoadingScreen } from '@/shared/loading-block';
import { SubmitButton } from '@/shared/submit-button';

type Props = PageProps<'/orders/[id]'>;

export const metadata: Metadata = {
  title: 'Your order',
  // The address of this page is all it takes to see the order.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function OrderPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <OrderDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderDetail({ params, searchParams }: Props) {
  const { id } = await params;
  const { vnpay: lastTry } = await searchParams;
  const order = await getOrder(id);
  if (!order) notFound();

  const isAwaitingPayment = order.status === 'awaiting-payment';
  const isPaidAtVnpay = order.paymentMethod === 'vnpay';
  const payment =
    isAwaitingPayment && !isPaidAtVnpay
      ? await getPaymentInstructions(order.id)
      : null;
  const vnpayDue =
    isAwaitingPayment && isPaidAtVnpay ? await getVnpayDue(order.id) : null;
  const heldUntil = (payment ?? vnpayDue)?.expiresAt;
  const canBeCancelled = isAwaitingPayment || order.status === 'placed';

  return (
    <article className="bleed">
      <div
        className="bleed py-10 lg:py-14"
        style={{ background: statusColours[order.status] }}
      >
        {/* A late transfer can still bring an expired order back. */}
        {(isAwaitingPayment || order.status === 'expired') && (
          <RefreshWhileWaiting />
        )}
        <div role="status">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {headline(order)}
          </h1>
          <p className="mt-3 max-w-prose">{explanation(order)}</p>
          {order.refundDueVnd > 0 && (
            <p className="mt-3 max-w-prose font-medium">
              We received {formatVnd(order.receivedVnd)} and owe you{' '}
              {formatVnd(order.refundDueVnd)}.{' '}
              {isPaidAtVnpay
                ? 'We will send it back to the card or account you paid with.'
                : `We will call ${order.contact.phone} to ask which account to send it to.`}
            </p>
          )}
          {order.refundedVnd > 0 && (
            <p className="mt-3 max-w-prose font-medium">
              We have sent {formatVnd(order.refundedVnd)} back to you.
            </p>
          )}
        </div>
        {heldUntil && (
          <p className="mt-3 font-medium">
            We hold your items until {formatTime(heldUntil)}
            <Countdown until={heldUntil} />.
          </p>
        )}
        <p className="mt-5 text-sm">
          Placed{' '}
          <time dateTime={order.placedAt}>
            {formatDateTime(order.placedAt)}
          </time>
        </p>
      </div>
      {payment && <PaymentPanel orderId={order.id} payment={payment} />}
      {vnpayDue && (
        <VnpayPanel
          orderId={order.id}
          due={vnpayDue}
          lastTry={typeof lastTry === 'string' ? lastTry : undefined}
        />
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div>
          <OrderLines order={order} />
          <Suspense>
            <GuideLink order={order} />
          </Suspense>
        </div>
        <section>
          <h2 className="font-semibold">Ship to</h2>
          <address className="mt-3 leading-relaxed wrap-anywhere not-italic">
            {order.contact.recipient}
            <br />
            {order.contact.phone}
            <br />
            {order.contact.address}
          </address>
          {order.contact.note && (
            <p className="mt-3 wrap-anywhere whitespace-pre-line text-muted">
              {order.contact.note}
            </p>
          )}
          {canBeCancelled && (
            <details className="mt-8">
              <summary className="cursor-pointer underline underline-offset-4">
                Cancel this order
              </summary>
              <form action={cancelOrder.bind(null, order.id)} className="mt-3">
                <p className="text-sm text-muted">
                  A cancelled order cannot be restored.
                </p>
                <SubmitButton className="keycap mt-3 cursor-pointer px-5 py-3 font-medium">
                  Yes, cancel the order
                </SubmitButton>
              </form>
            </details>
          )}
        </section>
      </div>
    </article>
  );
}

/** For whoever builds it at home. */
async function GuideLink({ order }: { order: Order }) {
  if (order.status === 'cancelled' || order.status === 'expired') return null;
  const parts = await listParts();
  const skus = order.lines.map(({ sku }) => sku);
  const isBuiltByUs = servicesIn(parts).some(({ sku }) => skus.includes(sku));
  const picks = picksFrom(toOptions(parts), skus);
  if (isBuiltByUs || !picks) return null;
  return (
    <p className="mt-8 rounded-xl bg-tile p-5">
      <span className="block text-lg font-bold">
        Everything there? Then build it.
      </span>
      <Link
        href={guideHref(picks)}
        className="mt-1 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
      >
        Open the guide for this keyboard
      </Link>
    </p>
  );
}

/** The same light colours as the mats, so dark text stays readable on all. */
const statusColours: Record<Order['status'], string> = {
  'awaiting-payment': '#f7c15e',
  placed: '#8fd0b0',
  shipping: '#a9cbfb',
  delivered: '#8fd0b0',
  returned: '#d3dbe6',
  expired: '#d3dbe6',
  cancelled: '#d3dbe6',
};

function headline(order: Order): ReactNode {
  // Browsers may otherwise break the line after the dash in the code.
  const code = <span className="whitespace-nowrap">{order.code}</span>;
  switch (order.status) {
    case 'awaiting-payment':
      return <>Order {code} awaits payment</>;
    case 'placed':
      return order.paymentMethod === 'cod' ? (
        <>Order {code} received</>
      ) : (
        <>Order {code} paid</>
      );
    case 'shipping':
      return <>Order {code} is on its way</>;
    case 'delivered':
      return <>Order {code} delivered</>;
    case 'returned':
      return <>Order {code} could not be delivered</>;
    case 'expired':
      return <>Order {code} has expired</>;
    case 'cancelled':
      return <>Order {code} cancelled</>;
  }
}

const COME_BACK =
  'To find this page again, use Track an order at the bottom of any page with your order code and phone number.';

function explanation(order: Order): string {
  switch (order.status) {
    case 'awaiting-payment':
      if (order.paymentMethod === 'vnpay') {
        return 'Pay at VNPay to confirm your order. This page updates by itself when the money arrives.';
      }
      return order.receivedVnd > 0
        ? `We received ${formatVnd(order.receivedVnd)}. Scan the new code below to send the rest.`
        : 'Scan the code with your banking app. This page updates by itself when the money arrives.';
    case 'placed':
      return order.paymentMethod === 'cod'
        ? `Have ${formatVnd(order.totalVnd)} in cash ready for the delivery. ${COME_BACK}`
        : `We are packing your order. ${COME_BACK}`;
    case 'shipping':
      return order.paymentMethod === 'cod'
        ? `Have ${formatVnd(order.totalVnd)} in cash ready for the delivery.`
        : 'Your items are on their way to you.';
    case 'delivered':
      return 'Thank you for shopping at Lach Cach.';
    case 'returned':
      return 'The courier could not reach you, so the items came back to us.';
    case 'expired':
      if (order.receivedVnd >= order.totalVnd) {
        return 'Your money arrived after we stopped holding the items, and someone else had already bought them.';
      }
      return order.receivedVnd > 0
        ? 'We did not receive the full amount in time, so the items are on sale again.'
        : 'We did not receive your money in time, so the items are on sale again. If you have just sent it, do not send it again: banks can be slow, and this page will update by itself.';
    case 'cancelled':
      return order.receivedVnd > 0
        ? 'The items are back in stock.'
        : 'The items are back in stock and you owe nothing.';
  }
}
