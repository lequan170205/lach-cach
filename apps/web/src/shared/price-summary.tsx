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
        <dt className="text-muted">Subtotal</dt>
        <dd>{formatVnd(subtotalVnd)}</dd>
      </div>
      <div className="flex justify-between gap-6">
        <dt className="text-muted">Shipping</dt>
        <dd>{shippingVnd === 0 ? 'Free' : formatVnd(shippingVnd)}</dd>
      </div>
      <div className="flex justify-between gap-6 border-t border-line pt-3 text-lg font-semibold">
        <dt>Total</dt>
        <dd>{formatVnd(totalVnd)}</dd>
      </div>
    </dl>
  );
}
