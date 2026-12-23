import { salesQuerySchema } from '@shop/contracts';
import Link from 'next/link';
import { Suspense } from 'react';
import { countOrders } from '@/features/order-desk/api';
import { getLowStock } from '@/features/product-desk/api';
import { SalesOverview } from '@/features/sales/components/sales-overview';
import { getStaff } from '@/features/staff/session';
import { listMessages } from '@/features/support/api';
import { formatCount } from '@/shared/format';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';

type Props = PageProps<'/admin'>;

export default function OverviewPage(props: Props) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Overview</h1>
      <Suspense fallback={<LoadingBlock />}>
        <Overview {...props} />
      </Suspense>
    </>
  );
}

async function Overview({ searchParams }: Props) {
  const [staff, { days }] = await Promise.all([
    getStaff(),
    searchParams.then((raw) => parseParams(salesQuerySchema, raw)),
  ]);
  const isAdmin = staff.role === 'admin';

  return (
    <div
      className={`mt-6 grid gap-10 ${isAdmin ? 'lg:grid-cols-[1fr_20rem] lg:gap-12' : 'max-w-xl'}`}
    >
      <div className="lg:order-last">
        <ToDo />
      </div>
      {isAdmin && <SalesOverview days={days} />}
    </div>
  );
}

async function ToDo() {
  const [counts, inbox, lowStock] = await Promise.all([
    countOrders(),
    listMessages({ filter: 'open' }),
    getLowStock(),
  ]);
  const tasks = [
    {
      label: 'Orders to ship',
      count: counts.toShip,
      href: '/admin/orders?status=placed',
    },
    {
      label: 'Orders on their way',
      count: counts.shipping,
      href: '/admin/orders?status=shipping',
    },
    {
      label: 'Refunds due',
      count: counts.refundsDue,
      href: '/admin/orders?refund=due',
    },
    {
      label: 'Messages to answer',
      count: inbox.open,
      href: '/admin/messages',
    },
  ];

  return (
    <>
      <h2 className="font-semibold">To do</h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-tile">
        {tasks.map(({ label, count, href }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex justify-between gap-4 px-4 py-3 -outline-offset-2 hover:bg-white"
            >
              {label}
              <span className="font-semibold tabular-nums">{count}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 font-semibold">Running low</h2>
      {lowStock.total === 0 ? (
        <p className="mt-2 text-muted">Every variant has more than 5 left.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-tile">
          {lowStock.items.map(
            ({ sku, productName, variantName, available }) => (
              <li key={sku}>
                <Link
                  href={`/admin/products${toQuery({ q: sku })}`}
                  className="flex justify-between gap-4 px-4 py-3 -outline-offset-2 hover:bg-white"
                >
                  <span>
                    {productName}
                    <span className="block text-sm text-muted">
                      {variantName}
                    </span>
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {available === 0 ? 'Sold out' : `${available} left`}
                  </span>
                </Link>
              </li>
            ),
          )}
        </ul>
      )}
      {lowStock.total > lowStock.items.length && (
        <p className="mt-2 text-sm text-muted">
          And{' '}
          {formatCount(lowStock.total - lowStock.items.length, 'other variant')}
          .
        </p>
      )}
    </>
  );
}
