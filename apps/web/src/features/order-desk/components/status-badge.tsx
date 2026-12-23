import type { OrderStatus } from '@shop/contracts';
import { statusLabels } from '../labels';

/** A filled dot means the shop still has something to do. */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const isOpen = status === 'placed' || status === 'shipping';
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap ${isOpen ? 'font-semibold' : 'text-muted'}`}
    >
      <span
        className={`size-2.5 rounded-full border-2 ${isOpen ? 'border-ink bg-ink' : 'border-muted'}`}
      />
      {statusLabels[status]}
    </span>
  );
}
