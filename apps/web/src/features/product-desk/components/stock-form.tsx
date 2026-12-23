'use client';

import { STOCK_REASONS } from '@shop/contracts';
import { useActionState } from 'react';
import { adjustStock } from '../actions';
import { reasonLabels } from '../labels';

const field = 'h-10 rounded-[7px] bg-white px-3 ring-1 ring-line';

/** Takes a difference, so that sales made meanwhile are not undone. */
export function StockForm({ sku, name }: { sku: string; name: string }) {
  const [state, action, pending] = useActionState(
    adjustStock.bind(null, sku),
    {},
  );

  return (
    <form action={action}>
      <div className="flex flex-wrap gap-2">
        <input
          name="change"
          type="number"
          min={-10_000}
          max={10_000}
          required
          placeholder="+20 or -3"
          aria-label={`Add or remove units ${name}`}
          className={`${field} w-32 tabular-nums placeholder:text-muted`}
        />
        <select
          name="reason"
          aria-label={`Reason for the change ${name}`}
          className={field}
        >
          {STOCK_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {reasonLabels[reason]}
            </option>
          ))}
        </select>
        <button
          disabled={pending}
          className="keycap h-10 cursor-pointer px-4 text-sm font-medium disabled:cursor-wait"
        >
          Adjust stock
        </button>
      </div>
      <p
        role="status"
        className={`mt-1.5 text-sm ${state.failed ? 'font-medium text-esc' : 'text-muted'}`}
      >
        {state.message}
      </p>
    </form>
  );
}
