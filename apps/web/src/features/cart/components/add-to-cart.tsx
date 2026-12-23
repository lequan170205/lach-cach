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
      <p className="flex min-h-12 items-center font-medium text-muted">
        Tạm hết hàng
      </p>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="sku" value={sku} />
      <button
        aria-disabled={pending}
        className="keycap keycap-primary min-h-12 w-full cursor-pointer px-6 font-semibold sm:w-auto"
      >
        Thêm vào giỏ
      </button>
      <p className="mt-3 min-h-6 text-sm" role="status">
        {state === 'added' && (
          <>
            Đã thêm vào giỏ.{' '}
            <Link
              href="/gio-hang"
              className="font-medium underline underline-offset-4"
            >
              Xem giỏ hàng
            </Link>
          </>
        )}
        {state === 'full' &&
          `Mỗi đơn chỉ đặt được tối đa ${MAX_LINE_QUANTITY} chiếc cùng loại.`}
        {state === null && (
          <span className="text-muted">
            {available <= LOW_STOCK ? `Chỉ còn ${available}` : 'Còn hàng'}
          </span>
        )}
      </p>
    </form>
  );
}
