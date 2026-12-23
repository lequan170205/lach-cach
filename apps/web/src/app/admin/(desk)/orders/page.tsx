import { listOrdersQuerySchema, type ListOrdersQuery } from '@shop/contracts';
import type { Metadata } from 'next';
import Form from 'next/form';
import Link from 'next/link';
import { Suspense } from 'react';
import { countOrders, listOrders } from '@/features/order-desk/api';
import { OrderList } from '@/features/order-desk/components/order-list';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';

export const metadata: Metadata = { title: 'Orders' };

const PATH = '/admin/orders';

type Props = PageProps<'/admin/orders'>;

export default function OrdersPage(props: Props) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Orders</h1>
      <Suspense fallback={<LoadingBlock />}>
        <Orders {...props} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: Props) {
  const query = parseParams(listOrdersQuerySchema, await searchParams);
  const [{ items, next }, counts] = await Promise.all([
    listOrders(query),
    countOrders(),
  ]);

  const tabs: { label: string; count?: number; filter: ListOrdersQuery }[] = [
    { label: 'All', filter: {} },
    { label: 'To ship', count: counts.toShip, filter: { status: 'placed' } },
    {
      label: 'In transit',
      count: counts.shipping,
      filter: { status: 'shipping' },
    },
    {
      label: 'Refund due',
      count: counts.refundsDue,
      filter: { refund: 'due' },
    },
  ];

  return (
    <>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-5">
        <nav aria-label="Filter orders" className="flex flex-wrap gap-2.5">
          {tabs.map(({ label, count, filter }) => (
            <Link
              key={label}
              href={PATH + toQuery(filter)}
              aria-current={
                query.status === filter.status && query.refund === filter.refund
                  ? 'true'
                  : undefined
              }
              className="keycap px-3.5 py-2 text-sm font-medium"
            >
              {label}{' '}
              {count !== undefined && (
                <span className="tabular-nums opacity-70">{count}</span>
              )}
            </Link>
          ))}
        </nav>
        <Form
          action={PATH}
          role="search"
          className="flex w-full gap-2 sm:w-auto"
        >
          <label htmlFor="q" className="sr-only">
            Search orders
          </label>
          <input
            key={query.q}
            id="q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={query.q}
            placeholder="Order code, phone or name"
            className="h-10 min-w-0 flex-1 rounded-[7px] bg-white px-3 ring-1 ring-line placeholder:text-muted sm:w-64"
          />
          <button className="keycap h-10 cursor-pointer px-4 text-sm font-medium">
            Search
          </button>
        </Form>
      </div>

      <div className="mt-6">
        {items.length > 0 ? (
          <OrderList orders={items} />
        ) : (
          <p className="rounded-xl bg-tile p-8 text-muted">
            {query.q ? `No orders match “${query.q}”.` : 'No orders here.'}
          </p>
        )}
      </div>

      {(query.after || next) && (
        <nav aria-label="Pages" className="mt-6 flex gap-3">
          {query.after && (
            <Link
              href={PATH + toQuery({ ...query, after: undefined })}
              className="keycap px-4 py-2.5 text-sm font-medium"
            >
              Back to the latest
            </Link>
          )}
          {next && (
            <Link
              href={PATH + toQuery({ ...query, after: next })}
              className="keycap px-4 py-2.5 text-sm font-medium"
            >
              Older orders
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
