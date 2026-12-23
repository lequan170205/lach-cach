import type { Order } from '@shop/contracts';
import { formatVnd } from '@/shared/format';
import { PriceSummary } from '@/shared/price-summary';

export function OrderLines({ order }: { order: Order }) {
  return (
    <section>
      <h2 className="font-semibold">Sản phẩm</h2>
      <ul className="mt-3 border-t border-line">
        {order.lines.map((line) => (
          <li
            key={line.sku}
            className="flex justify-between gap-6 border-b border-line py-3"
          >
            <span>
              {line.productName}
              <span className="block text-sm text-muted">
                {line.variantName}, {line.quantity} ×{' '}
                {formatVnd(line.unitPriceVnd)}
              </span>
            </span>
            <span className="tabular-nums">{formatVnd(line.lineTotalVnd)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5">
        <PriceSummary {...order} />
      </div>
    </section>
  );
}
