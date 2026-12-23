import Link from 'next/link';
import { Suspense } from 'react';
import { countUnits } from '../cart';
import { readCart } from '../cart-cookie';

export function CartLink() {
  return (
    <Link
      href="/gio-hang"
      className="keycap flex min-h-11 items-center px-3 text-sm font-semibold"
    >
      Giỏ hàng
      <Suspense>
        <CartCount />
      </Suspense>
    </Link>
  );
}

async function CartCount() {
  const cart = await readCart();
  if (!cart) return null;
  return (
    <span className="ml-1.5 tabular-nums" data-testid="cart-count">
      {countUnits(cart.lines)}
    </span>
  );
}
