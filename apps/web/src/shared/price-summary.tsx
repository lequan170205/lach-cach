import { formatVnd } from './format';

export function PriceSummary({
  subtotalVnd,
  shippingVnd,
  totalVnd,
}: {
  subtotalVnd: number;
  shippingVnd: number;
  totalVnd: number;
}) {
  return (
    <dl className="space-y-2 tabular-nums">
      <div className="flex justify-between gap-6">
        <dt className="text-muted">Tạm tính</dt>
        <dd>{formatVnd(subtotalVnd)}</dd>
      </div>
      <div className="flex justify-between gap-6">
        <dt className="text-muted">Phí giao hàng</dt>
        <dd>{shippingVnd === 0 ? 'Miễn phí' : formatVnd(shippingVnd)}</dd>
      </div>
      <div className="flex justify-between gap-6 border-t border-line pt-3 text-lg font-semibold">
        <dt>Tổng cộng</dt>
        <dd>{formatVnd(totalVnd)}</dd>
      </div>
    </dl>
  );
}
