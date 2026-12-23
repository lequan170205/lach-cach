'use client';

import { MAX_LINE_QUANTITY, type Stock } from '@shop/contracts';
import Link from 'next/link';
import { use, useActionState } from 'react';
import { addToCart } from '../actions';

const LOW_STOCK = 5;

/** Reads the stock on its own, so the rest of the page can come from cache. */
export function AddToCart({
  sku,
  stock,
}: {
  sku: string;
  stock: Promise<Stock>;
}) {
  const available = use(stock)[sku] ?? 0;
  const [state, action, pending] = useActionState(addToCart, null);

  if (available === 0) {
    return (
      <p className="flex min-h-12 items-center font-medium">Sold out for now</p>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="sku" value={sku} />
      <button
        aria-disabled={pending}
        className="keycap keycap-primary min-h-12 w-full cursor-pointer px-6 font-semibold sm:w-auto"
      >
        Add to cart
      </button>
      <p className="mt-3 min-h-6 text-sm" role="status">
        {state === 'added' && (
          <>
            Added to your cart.{' '}
            <Link
              href="/cart"
              className="font-medium underline underline-offset-4"
            >
              View cart
            </Link>
          </>
        )}
        {state === 'full' &&
          `An order takes at most ${MAX_LINE_QUANTITY} of the same item.`}
        {state === null &&
          (available <= LOW_STOCK ? `Only ${available} left` : 'In stock')}
      </p>
    </form>
  );
}
