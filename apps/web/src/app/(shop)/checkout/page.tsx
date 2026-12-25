import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { isOrderable, quoteCart } from '@/features/cart/api';
import { readCart } from '@/features/cart/cart-cookie';
import { ProductTile } from '@/features/catalog/art/product-art';
import { listPaymentMethods } from '@/features/payment/api';
import { CheckoutForm } from '@/features/ordering/components/checkout-form';
import { formatVnd } from '@/shared/format';
import { LoadingScreen } from '@/shared/loading-block';
import { PriceSummary } from '@/shared/price-summary';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <>
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Checkout
      </h1>
      <Suspense fallback={<LoadingScreen />}>
        <Checkout />
      </Suspense>
    </>
  );
}

async function Checkout() {
  const cart = await readCart();
  if (!cart) redirect('/cart');
  const [quote, paymentMethods] = await Promise.all([
    quoteCart(cart.lines),
    listPaymentMethods(),
  ]);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <CheckoutForm
        totalVnd={quote.totalVnd}
        orderable={isOrderable(quote)}
        paymentMethods={paymentMethods}
      />
      <aside
        aria-labelledby="summary"
        className="self-start rounded-xl bg-tile p-6 max-lg:order-first"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="summary" className="text-lg font-bold">
            Your order
          </h2>
          <Link href="/cart" className="text-sm underline underline-offset-4">
            Edit cart
          </Link>
        </div>
        <ul className="my-5 space-y-4">
          {quote.lines.map((line) => (
            <li key={line.sku} className="flex items-start gap-3.5">
              <ProductTile
                slug={line.productSlug}
                specs={line.specs}
                appearance={line.appearance}
                className="w-18 shrink-0 rounded-md"
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{line.productName}</span>
                <span className="block text-sm text-muted">
                  {line.variantName}, quantity {line.quantity}
                </span>
                {line.quantity > line.available && (
                  <span className="block text-sm font-medium text-esc">
                    {line.available === 0
                      ? 'Sold out'
                      : `Only ${line.available} left`}
                  </span>
                )}
              </span>
              <span className="tabular-nums">
                {formatVnd(line.lineTotalVnd)}
              </span>
            </li>
          ))}
        </ul>
        <PriceSummary {...quote} />
      </aside>
    </div>
  );
}
