import { salesQuerySchema } from '@shop/contracts';
import Link from 'next/link';
import { Suspense } from 'react';
import { countOrders } from '@/features/order-desk/api';
import { getLowStock } from '@/features/product-desk/api';
import { SalesOverview } from '@/features/sales/components/sales-overview';
import { getStaff } from '@/features/staff/session';
import { listMessages } from '@/features/support/api';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';

type Props = PageProps<'/quan-tri'>;

export default function OverviewPage(props: Props) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Tổng quan</h1>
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
      label: 'Đơn chờ giao',
      count: counts.toShip,
      href: '/quan-tri/don-hang?status=placed',
    },
    {
      label: 'Đơn đang giao',
      count: counts.shipping,
      href: '/quan-tri/don-hang?status=shipping',
    },
    {
      label: 'Đơn cần hoàn tiền',
      count: counts.refundsDue,
      href: '/quan-tri/don-hang?refund=due',
    },
    {
      label: 'Tin nhắn chờ trả lời',
      count: inbox.open,
      href: '/quan-tri/tin-nhan',
    },
  ];

  return (
    <>
      <h2 className="font-semibold">Việc cần làm</h2>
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

      <h2 className="mt-8 font-semibold">Sắp hết hàng</h2>
      {lowStock.total === 0 ? (
        <p className="mt-2 text-muted">Mọi phiên bản đều còn hơn 5 món.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-tile">
          {lowStock.items.map(
            ({ sku, productName, variantName, available }) => (
              <li key={sku}>
                <Link
                  href={`/quan-tri/san-pham${toQuery({ q: sku })}`}
                  className="flex justify-between gap-4 px-4 py-3 -outline-offset-2 hover:bg-white"
                >
                  <span>
                    {productName}
                    <span className="block text-sm text-muted">
                      {variantName}
                    </span>
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {available === 0 ? 'Hết hàng' : `Còn ${available}`}
                  </span>
                </Link>
              </li>
            ),
          )}
        </ul>
      )}
      {lowStock.total > lowStock.items.length && (
        <p className="mt-2 text-sm text-muted">
          Và {lowStock.total - lowStock.items.length} phiên bản khác.
        </p>
      )}
    </>
  );
}
