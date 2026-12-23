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
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Giỏ hàng
      </h1>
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
      <div className="mt-8 border-t-2 border-ink pt-6">
        <p className="text-2xl font-bold">Giỏ hàng đang trống</p>
        <p className="mt-2 text-muted">
          Bắt đầu từ một bộ kit, rồi chọn switch và keycap đi cùng.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/rap-phim"
            className="keycap keycap-primary flex min-h-12 items-center px-5 font-semibold"
          >
            Tự ráp một bộ
          </Link>
          <Link
            href="/san-pham?kind=keyboard-kit"
            className="keycap flex min-h-12 items-center px-5 font-semibold"
          >
            Xem kit bàn phím
          </Link>
        </div>
      </div>
    );
  }

  const quote = await quoteCart(cart.lines);

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_23rem] lg:gap-14">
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
        <ul className="border-t-2 border-ink">
          {quote.lines.map((line) => (
            <CartLine key={line.sku} line={line} />
          ))}
        </ul>
      </div>
      <aside
        aria-label="Tổng tiền"
        className="self-start rounded-xl bg-tile p-6 lg:sticky lg:top-6"
      >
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
