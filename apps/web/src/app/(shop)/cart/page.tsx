import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { removeFromCart } from '@/features/cart/actions';
import { isOrderable, quoteCart } from '@/features/cart/api';
import { extraServices } from '@/features/cart/extra-services';
import { readCart } from '@/features/cart/cart-cookie';
import { CartLine } from '@/features/cart/components/cart-line';
import { formatCount } from '@/shared/format';
import { PriceSummary } from '@/shared/price-summary';
import { SubmitButton } from '@/shared/submit-button';

export const metadata: Metadata = {
  title: 'Cart',
  robots: { index: false },
};

export default function CartPage() {
  return (
    <>
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Cart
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
        <p className="text-2xl font-bold">Your cart is empty</p>
        <p className="mt-2 text-muted">
          Start with a kit, then choose switches and keycaps to go with it.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/builder"
            className="keycap keycap-primary flex min-h-12 items-center px-5 font-semibold"
          >
            Build a keyboard
          </Link>
          <Link
            href="/products?kind=keyboard-kit"
            className="keycap flex min-h-12 items-center px-5 font-semibold"
          >
            Browse keyboard kits
          </Link>
        </div>
      </div>
    );
  }

  const quote = await quoteCart(cart.lines);
  const extra = extraServices(quote.lines);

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
              {formatCount(quote.discontinued.length, 'item')} in your cart{' '}
              {quote.discontinued.length === 1 ? 'is' : 'are'} no longer on
              sale.
            </p>
            <SubmitButton className="mt-1 cursor-pointer underline underline-offset-4">
              Remove from cart
            </SubmitButton>
          </form>
        )}
        {extra > 0 && (
          <p className="mb-4 rounded-xl bg-tile p-4 font-medium ring-2 ring-esc">
            {formatCount(extra, 'keyboard')} to build, but no kit for it. Remove
            the assembly, or{' '}
            <Link href="/builder" className="underline underline-offset-4">
              add a kit
            </Link>
            .
          </p>
        )}
        <ul className="border-t-2 border-ink">
          {quote.lines.map((line) => (
            <CartLine key={line.sku} line={line} />
          ))}
        </ul>
      </div>
      <aside
        aria-label="Total"
        className="self-start rounded-xl bg-tile p-6 lg:sticky lg:top-6"
      >
        <PriceSummary {...quote} />
        {isOrderable(quote) ? (
          <Link
            href="/checkout"
            className="keycap keycap-primary mt-6 flex min-h-12 items-center justify-center px-6 font-semibold"
          >
            Check out
          </Link>
        ) : (
          <p className="mt-6 text-sm text-muted">
            Fix the highlighted items to check out.
          </p>
        )}
      </aside>
    </div>
  );
}
