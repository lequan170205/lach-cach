import type { OrderSummary } from '@shop/contracts';
import Link from 'next/link';
import { formatCount, formatShortDateTime, formatVnd } from '@/shared/format';
import { paymentLabels } from '../labels';
import { StatusBadge } from './status-badge';

export function OrderList({ orders }: { orders: OrderSummary[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl bg-tile">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`/admin/orders/${order.id}`}
            className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 px-4 py-3.5 -outline-offset-2 hover:bg-white sm:px-5 lg:grid-cols-[9rem_1fr_10rem_10rem_8rem] lg:items-center"
          >
            <span>
              <span className="font-semibold whitespace-nowrap">
                {order.code}
              </span>
              <time
                dateTime={order.placedAt}
                className="block text-sm text-muted"
              >
                {formatShortDateTime(order.placedAt)}
              </time>
            </span>
            <span className="text-right tabular-nums lg:order-last">
              {formatVnd(order.totalVnd)}
              <span className="block text-sm text-muted">
                {formatCount(order.units, 'item')}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block truncate">{order.recipient}</span>
              <span className="block text-sm text-muted">{order.phone}</span>
            </span>
            <span className="self-center text-right text-sm lg:text-left">
              <StatusBadge status={order.status} />
            </span>
            <span className="col-span-2 text-sm text-muted lg:col-span-1">
              {order.refundDueVnd > 0 ? (
                <strong className="font-semibold text-esc">
                  Refund {formatVnd(order.refundDueVnd)}
                </strong>
              ) : (
                paymentLabels[order.paymentMethod]
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
