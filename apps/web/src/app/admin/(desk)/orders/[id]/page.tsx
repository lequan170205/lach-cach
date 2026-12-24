import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AuditTrail } from '@/features/audit/components/audit-trail';
import { listAudit } from '@/features/audit/api';
import { OrderActions } from '@/features/order-desk/components/order-actions';
import { StatusBadge } from '@/features/order-desk/components/status-badge';
import { paymentLabels } from '@/features/order-desk/labels';
import { getOrder } from '@/features/ordering/api';
import { OrderLines } from '@/features/ordering/components/order-lines';
import { getStaff } from '@/features/staff/session';
import { formatDateTime, formatVnd } from '@/shared/format';
import { LoadingBlock } from '@/shared/loading-block';

export const metadata: Metadata = { title: 'Order details' };

type Props = PageProps<'/admin/orders/[id]'>;

export default function OrderDeskPage(props: Props) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <OrderDetails {...props} />
    </Suspense>
  );
}

async function OrderDetails({ params }: Props) {
  const staff = await getStaff();
  const order = await getOrder((await params).id);
  if (!order) notFound();
  const { contact } = order;

  return (
    <>
      <Link
        href="/admin/orders"
        className="text-sm underline underline-offset-4"
      >
        All orders
      </Link>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight whitespace-nowrap">
          {order.code}
        </h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-muted">
        Placed{' '}
        <time dateTime={order.placedAt}>{formatDateTime(order.placedAt)}</time>
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <div>
          <OrderActions order={order} mayRefund={staff.role === 'admin'} />
          <OrderLines order={order} />
        </div>
        <div className="space-y-8">
          <section>
            <h2 className="font-semibold">Ship to</h2>
            <address className="mt-2 leading-relaxed wrap-anywhere not-italic">
              {contact.recipient}
              <br />
              <a
                href={`tel:${contact.phone}`}
                className="underline underline-offset-4"
              >
                {contact.phone}
              </a>
              <br />
              {contact.address}
            </address>
            {contact.note && (
              <p className="mt-2 rounded-xl bg-tile p-3 wrap-anywhere whitespace-pre-line">
                {contact.note}
              </p>
            )}
          </section>
          <section>
            <h2 className="font-semibold">Payment</h2>
            <dl className="mt-2 space-y-1.5 tabular-nums">
              <Row label="Method">{paymentLabels[order.paymentMethod]}</Row>
              {order.receivedVnd > 0 && (
                <Row label="Received">{formatVnd(order.receivedVnd)}</Row>
              )}
              {order.refundedVnd > 0 && (
                <Row label="Refunded">{formatVnd(order.refundedVnd)}</Row>
              )}
              {order.refundDueVnd > 0 && (
                <Row label="Still to refund">
                  {formatVnd(order.refundDueVnd)}
                </Row>
              )}
            </dl>
          </section>
          {staff.role === 'admin' && <OrderHistory code={order.code} />}
          <Link
            href={`/orders/${order.id}`}
            className="inline-block underline underline-offset-4"
          >
            See the customer’s page
          </Link>
        </div>
      </div>
    </>
  );
}

async function OrderHistory({ code }: { code: string }) {
  const { items } = await listAudit({ subject: code });
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="font-semibold">History</h2>
      <div className="mt-2">
        <AuditTrail entries={items} hideSubject />
      </div>
    </section>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
