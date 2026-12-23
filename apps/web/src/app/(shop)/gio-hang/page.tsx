import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { removeFromCart } from '@/features/cart/actions';
import { isOrderable, quoteCart } from '@/features/cart/api';
import { readCart } from '@/features/cart/cart-cookie';
import { CartLine } from '@/features/cart/components/cart-line';
import { PriceSummary } from '@/shared/price-summary';
import { SubmitButton } from '@/shared/submit-button';

export const metadata: Metadata = {
  title: 'Giỏ hàng',
  robots: { index: false },
};

export default function CartPage() {
  return (
    <>
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight">Giỏ hàng</h1>
      <Suspense fallback={<div className="mt-8 h-64 rounded-xl bg-tile" />}>
        <CartContents />
      </Suspense>
    </>
  );
}

async function CartContents() {
  const cart = await readCart();
  if (!cart) {
    return (
      <div className="mt-8 rounded-xl bg-tile p-8">
        <p className="text-lg font-semibold">Giỏ hàng đang trống</p>
        <p className="mt-1 text-muted">
          Bắt đầu từ một bộ kit, rồi chọn switch và keycap đi cùng.
        </p>
        <Link
          href="/san-pham?kind=keyboard-kit"
          className="keycap mt-6 inline-block px-5 py-3 font-medium"
        >
          Xem kit bàn phím
        </Link>
      </div>
    );
  }

  const quote = await quoteCart(cart.lines);

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
      <div>
        {quote.discontinued.length > 0 && (
          <form
            action={removeFromCart}
            className="mb-4 rounded-xl bg-tile p-4 ring-2 ring-esc"
          >
            {quote.discontinued.map((sku) => (
              <input key={sku} type="hidden" name="sku" value={sku} />
            ))}
            <p className="font-medium">
              {quote.discontinued.length} món trong giỏ không còn bán nữa.
            </p>
            <SubmitButton className="mt-1 cursor-pointer underline underline-offset-4">
              Bỏ khỏi giỏ
            </SubmitButton>
          </form>
        )}
        <ul className="border-t border-line">
          {quote.lines.map((line) => (
            <CartLine key={line.sku} line={line} />
          ))}
        </ul>
      </div>
      <aside aria-label="Tổng tiền" className="self-start lg:sticky lg:top-6">
        <PriceSummary {...quote} />
        {isOrderable(quote) ? (
          <Link
            href="/dat-hang"
            className="keycap keycap-primary mt-6 flex min-h-12 items-center justify-center px-6 font-semibold"
          >
            Đặt hàng
          </Link>
        ) : (
          <p className="mt-6 text-sm text-muted">
            Sửa các món được đánh dấu để đặt hàng.
          </p>
        )}
      </aside>
    </div>
  );
}
