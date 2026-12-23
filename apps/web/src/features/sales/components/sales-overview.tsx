import {
  SALES_PERIODS,
  type SalesQuery,
  type SalesReport,
} from '@shop/contracts';
import Link from 'next/link';
import { formatVnd } from '@/shared/format';
import { getSales } from '../api';
import { changeFrom } from '../scale';
import { SalesChart } from './sales-chart';

export async function SalesOverview({ days }: SalesQuery) {
  const report = await getSales({ days });
  const { total, previous } = report;

  return (
    <section aria-label="Doanh thu">
      <nav aria-label="Khoảng thời gian" className="flex gap-2.5">
        {SALES_PERIODS.map((period) => (
          <Link
            key={period}
            href={`/quan-tri?days=${period}`}
            scroll={false}
            aria-current={period === days ? 'true' : undefined}
            className="keycap px-3.5 py-2 text-sm font-medium"
          >
            {period} ngày
          </Link>
        ))}
      </nav>

      <div className="mt-6 rounded-2xl bg-tile p-5 sm:p-7">
        <dl className="flex flex-wrap items-end gap-x-14 gap-y-5">
          <Figure
            label="Doanh thu"
            value={formatVnd(total.revenueVnd)}
            change={changeFrom(previous.revenueVnd, total.revenueVnd)}
            days={days}
            lead
          />
          <Figure
            label="Đơn bán được"
            value={total.orders.toLocaleString('vi-VN')}
            change={changeFrom(previous.orders, total.orders)}
            days={days}
          />
          <Figure
            label="Trung bình mỗi đơn"
            value={formatVnd(average(total))}
            change={changeFrom(average(previous), average(total))}
            days={days}
          />
        </dl>
        <SalesChart key={days} days={report.days} />
        <p className="mt-4 text-sm text-muted">
          Gồm phí giao hàng. Không tính đơn chưa thanh toán, hết hạn, đã hủy hay
          bị trả về.
        </p>
      </div>

      <TopProducts products={report.topProducts} days={days} />
    </section>
  );
}

const average = ({ revenueVnd, orders }: SalesReport['total']) =>
  orders === 0 ? 0 : Math.round(revenueVnd / orders);

function Figure({
  label,
  value,
  change,
  days,
  lead = false,
}: {
  label: string;
  value: string;
  change: string | null;
  days: number;
  /** The one number the page is about. */
  lead?: boolean;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd>
        <span
          className={`block font-semibold tracking-tight ${lead ? 'text-4xl sm:text-5xl' : 'text-2xl'}`}
        >
          {value}
        </span>
        <span className="mt-1 block text-sm text-muted">
          {change
            ? `${change} so với ${days} ngày trước đó`
            : 'Chưa có gì để so sánh'}
        </span>
      </dd>
    </div>
  );
}

function TopProducts({
  products,
  days,
}: {
  products: SalesReport['topProducts'];
  days: number;
}) {
  const best = products[0]?.revenueVnd ?? 0;
  if (best === 0) return null;
  return (
    <div className="mt-8">
      <h2 className="font-semibold">Bán chạy nhất trong {days} ngày</h2>
      <ol className="mt-3 space-y-3">
        {products.map(({ name, units, revenueVnd }) => (
          <li key={name}>
            <p className="flex justify-between gap-6">
              <span>
                {name} <span className="text-sm text-muted">{units} món</span>
              </span>
              <span className="tabular-nums">{formatVnd(revenueVnd)}</span>
            </p>
            <div
              className="mt-1 h-2 rounded-r-[4px] bg-chart"
              style={{ width: `${(revenueVnd / best) * 100}%` }}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
