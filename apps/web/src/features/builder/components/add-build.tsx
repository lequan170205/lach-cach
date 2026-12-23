'use client';

import type { CartLine } from '@shop/contracts';
import Link from 'next/link';
import { useActionState } from 'react';
import { addBuildToCart } from '@/features/cart/actions';

export function AddBuild({ lines }: { lines: CartLine[] }) {
  const [state, action, pending] = useActionState(addBuildToCart, null);

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
      <p className="text-right text-sm empty:hidden" role="status">
        {state === 'added' && 'Added everything to your cart.'}
        {state === 'full' && 'Your cart has no room for the whole build.'}
      </p>
      {state === 'added' ? (
        <Link
          href="/cart"
          className="keycap keycap-primary flex min-h-12 items-center px-5 font-semibold"
        >
          View cart
        </Link>
      ) : (
        <form action={action}>
          <input type="hidden" name="lines" value={JSON.stringify(lines)} />
          <button
            aria-disabled={pending}
            className="keycap keycap-primary min-h-12 cursor-pointer px-5 font-semibold"
          >
            Add all to cart
          </button>
        </form>
      )}
    </div>
  );
}
